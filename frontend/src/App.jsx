import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  BarChart3,
  CheckCircle2,
  Compass,
  ExternalLink,
  LayoutDashboard,
  LogIn,
  LogOut,
  Settings,
  SlidersHorizontal,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { api } from './api/client';
import {
  auth,
  signOutUser,
  subscribeUserData,
} from './firebase';
import RateIssuesView from './components/RateIssuesView';
import ScoreResultsView from './components/ScoreResultsView';
import CandidateMatchView from './components/CandidateMatchView';
import SetupView from './components/SetupView';
import AdminConsoleView from './components/AdminConsoleView';
import AuthModal from './components/AuthModal';
import { leaningTone } from './utils/scoring';

const PENDING_INVITE_KEY = 'civic_compass_pending_invite';
const VISIT_LOGGED_KEY = 'civic_compass_visit_logged';
const ATTRIBUTION_KEY = 'civic_compass_attribution';

function readInitialAttribution() {
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = (params.get('utm_source') || params.get('ref') || '').trim();
    const hasInvite = Boolean(params.get('invite'));
    const hasJoin = Boolean(params.get('join'));

    let externalRefUrl = '';
    let externalRefHost = '';
    if (document.referrer) {
      try {
        const refUrl = new URL(document.referrer);
        if (refUrl.hostname && refUrl.hostname !== window.location.hostname) {
          externalRefUrl = refUrl.href.slice(0, 300);
          externalRefHost = refUrl.hostname.replace(/^www\./i, '');
        }
      } catch {
        // ignore malformed referrer
      }
    }

    const freshSource =
      utmSource ||
      (hasInvite
        ? 'Friend Invite Link'
        : hasJoin
        ? 'Group Invite Link'
        : externalRefHost || '');

    if (freshSource) {
      const payload = {
        referrer_source: freshSource.slice(0, 120),
        referrer_url: externalRefUrl,
      };
      sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(payload));
      return payload;
    }

    const cached = sessionStorage.getItem(ATTRIBUTION_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && typeof parsed.referrer_source === 'string') {
        return parsed;
      }
    }
    return { referrer_source: 'Direct', referrer_url: '' };
  } catch {
    return { referrer_source: 'Direct', referrer_url: '' };
  }
}

function readInitialPendingInvite() {
  try {
    const params = new URLSearchParams(window.location.search);
    const inviteCode = (params.get('invite') || params.get('join') || '')
      .trim()
      .toUpperCase();
    if (inviteCode) {
      sessionStorage.setItem(PENDING_INVITE_KEY, inviteCode);
      params.delete('invite');
      params.delete('join');
      const remaining = params.toString();
      const nextUrl =
        window.location.pathname +
        (remaining ? `?${remaining}` : '') +
        window.location.hash;
      window.history.replaceState({}, '', nextUrl);
      return inviteCode;
    }
    return sessionStorage.getItem(PENDING_INVITE_KEY) || '';
  } catch {
    return '';
  }
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(() =>
    window.location.pathname.startsWith('/admin')
  );
  const [activeTab, setActiveTab] = useState('rate');
  const [loading, setLoading] = useState(true);
  const [authResolved, setAuthResolved] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const [authUser, setAuthUser] = useState(null);
  const [authFallbackUrl, setAuthFallbackUrl] = useState(null);
  const [authModal, setAuthModal] = useState({
    open: false,
    mode: 'signin',
    subtitle: '',
  });
  const authResolverRef = useRef(null);

  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(window.location.pathname.startsWith('/admin'));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openAdminConsole = useCallback(() => {
    if (!window.location.pathname.startsWith('/admin')) {
      window.history.pushState({}, '', '/admin');
    }
    setIsAdminRoute(true);
  }, []);

  const closeAdminConsole = useCallback(() => {
    if (window.location.pathname.startsWith('/admin')) {
      window.history.pushState({}, '', '/');
    }
    setIsAdminRoute(false);
  }, []);

  const [initialAttribution] = useState(() => readInitialAttribution());
  const [pendingInviteCode, setPendingInviteCode] = useState(() =>
    readInitialPendingInvite()
  );
  const [invitePreview, setInvitePreview] = useState(null);
  const redeemingRef = useRef(false);

  const [profile, setProfile] = useState(null);
  const [issues, setIssues] = useState([]);
  const [assessment, setAssessment] = useState(null);
  const [history, setHistory] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [friends, setFriends] = useState([]);
  const [friendGroups, setFriendGroups] = useState([]);

  const [draftRatings, setDraftRatings] = useState({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saving, setSaving] = useState(false);

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3200);
  }, []);

  const clearPendingInvite = useCallback(() => {
    setPendingInviteCode('');
    setInvitePreview(null);
    try {
      sessionStorage.removeItem(PENDING_INVITE_KEY);
    } catch {}
  }, []);

  const buildDraftRatings = useCallback((issueList, savedAssessment, prevDraft = {}) => {
    const savedByIssue = {};
    for (const r of savedAssessment?.ratings || []) {
      savedByIssue[r.issue_id] = r;
    }

    const nextDraft = {};
    for (const issue of issueList) {
      if (!issue.active) continue;
      const saved = savedByIssue[issue.id];
      const existing = prevDraft[issue.id];
      nextDraft[issue.id] = saved
        ? {
            issue_id: issue.id,
            raw_score: saved.raw_score,
            scale_max: saved.scale_max,
            weight: saved.weight,
          }
        : existing || {
            issue_id: issue.id,
            raw_score: 3,
            scale_max: 5,
            weight: issue.default_weight,
          };
    }
    return nextDraft;
  }, []);

  const loadData = useCallback(
    async (user, preserveDraft = false) => {
      try {
        setError(null);
        const [issuesRes, candidatesRes] = await Promise.all([
          api.getIssues(false),
          api.getCandidates(),
        ]);

        const issueList = issuesRes.issues || [];
        setIssues(issueList);
        setCandidates(candidatesRes.candidates || []);

        if (user) {
          const [profileRes, currentRes, historyRes, friendsRes, groupsRes] =
            await Promise.all([
              api.getProfile(),
              api.getCurrentAssessment(),
              api.getAssessments(),
              api.getFriends(),
              api.getFriendGroups(),
            ]);
          const currentAssessment = currentRes.assessment || null;
          setProfile(profileRes.profile);
          setAssessment(currentAssessment);
          setHistory(historyRes.assessments || []);
          setFriends(friendsRes.friends || []);
          setFriendGroups(groupsRes.friend_groups || []);
          setDraftRatings((prev) =>
            preserveDraft
              ? buildDraftRatings(issueList, null, prev)
              : buildDraftRatings(issueList, currentAssessment)
          );
          if (!preserveDraft) setHasUnsavedChanges(false);
        } else {
          setProfile(null);
          setAssessment(null);
          setHistory([]);
          setFriends([]);
          setFriendGroups([]);
          setDraftRatings((prev) => buildDraftRatings(issueList, null, prev));
        }
      } catch (err) {
        setError(err.message || 'Unable to load evaluation data.');
      } finally {
        setLoading(false);
      }
    },
    [buildDraftRatings]
  );

  // Load non-PII invite preview when visiting via ?invite=CC-... or ?join=GRP-...
  useEffect(() => {
    if (!pendingInviteCode) {
      setInvitePreview(null);
      return;
    }
    let cancelled = false;
    api
      .getInvitePreview(pendingInviteCode)
      .then((res) => {
        if (!cancelled) setInvitePreview(res.invite || null);
      })
      .catch(() => {
        if (!cancelled) clearPendingInvite();
      });
    return () => {
      cancelled = true;
    };
  }, [pendingInviteCode, clearPendingInvite]);

  // Automatically accept pending personal/group invite once the user signs in
  useEffect(() => {
    if (!authUser || !pendingInviteCode || redeemingRef.current) return;
    redeemingRef.current = true;
    const code = pendingInviteCode;

    (async () => {
      try {
        if (code.startsWith('CC-')) {
          const res = await api.connectFriend(code, true);
          const friendName = res.friend?.display_name || 'your friend';
          showToast(`Connected with ${friendName}!`);
          const friendsRes = await api.getFriends();
          setFriends(friendsRes.friends || []);
        } else if (code.startsWith('GRP-')) {
          const res = await api.joinFriendGroup(code, true);
          const gName = res.friend_group?.name || 'the friend group';
          showToast(`Joined ${gName}!`);
          const groupsRes = await api.getFriendGroups();
          setFriendGroups(groupsRes.friend_groups || []);
        }
      } catch (err) {
        showToast(err.message || 'Could not redeem invite code');
      } finally {
        clearPendingInvite();
        redeemingRef.current = false;
      }
    })();
  }, [authUser, pendingInviteCode, clearPendingInvite, showToast]);

  const [seenFriendsAt, setSeenFriendsAt] = useState('');

  useEffect(() => {
    if (!authUser?.uid) {
      setSeenFriendsAt('');
      return;
    }
    try {
      setSeenFriendsAt(
        localStorage.getItem(`civic_compass_friends_seen_${authUser.uid}`) || ''
      );
    } catch {
      setSeenFriendsAt('');
    }
  }, [authUser?.uid]);

  const markFriendsSeen = useCallback(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const nowIso = new Date().toISOString();
    setSeenFriendsAt(nowIso);
    try {
      localStorage.setItem(`civic_compass_friends_seen_${uid}`, nowIso);
    } catch {}
  }, []);

  const newFriendIds = new Set(
    friends
      .filter(
        (f) =>
          !f.requested_by_me &&
          f.connected_at &&
          (!seenFriendsAt || f.connected_at > seenFriendsAt)
      )
      .map((f) => f.user_id)
  );

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) setAuthFallbackUrl(null);
      await loadData(user, false);
      setAuthResolved(true);
    });

    const unsubLive = subscribeUserData(
      (liveProfile) => {
        if (liveProfile) setProfile((prev) => ({ ...(prev || {}), ...liveProfile }));
      },
      (liveAssessments) => {
        if (liveAssessments.length > 0) {
          setHistory(liveAssessments);
          setAssessment(liveAssessments[0]);
        }
      },
      async ({ isInitial, added }) => {
        if (isInitial) return;
        try {
          const friendsRes = await api.getFriends();
          const updatedList = friendsRes.friends || [];
          setFriends(updatedList);
          const myUid = auth.currentUser?.uid;
          const incoming = added.find((doc) => doc.requestedBy && doc.requestedBy !== myUid);
          if (incoming) {
            const matched = updatedList.find((f) => f.user_id === incoming.requestedBy);
            showToast(
              `${matched?.display_name || 'A friend'} just connected via your invite!`
            );
          }
        } catch {}
      },
      async ({ isInitial, modified }) => {
        if (isInitial) return;
        try {
          const groupsRes = await api.getFriendGroups();
          const updatedGroups = groupsRes.friend_groups || [];
          setFriendGroups(updatedGroups);
          if (modified.length > 0) {
            const gName = modified[0].name || 'your friend group';
            showToast(`New member update in ${gName}!`);
          }
        } catch {}
      }
    );

    return () => {
      unsubAuth();
      unsubLive();
    };
  }, [loadData, showToast]);

  // Log one visit per browser session (skipping /admin console visits)
  useEffect(() => {
    if (!authResolved || isAdminRoute) return;
    try {
      if (sessionStorage.getItem(VISIT_LOGGED_KEY)) return;
      sessionStorage.setItem(VISIT_LOGGED_KEY, '1');
    } catch {
      // ignore storage errors
    }
    api.logVisit({
      path: window.location.pathname || '/',
      referrer_source: initialAttribution.referrer_source,
      referrer_url: initialAttribution.referrer_url,
    });
  }, [authResolved, isAdminRoute, initialAttribution]);

  // Persist first-touch web/UTM referrer source on signed-in user profile (non-destructive)
  useEffect(() => {
    if (!authUser || isAdminRoute) return;
    if (!initialAttribution?.referrer_source) return;
    api.recordAttribution(initialAttribution);
  }, [authUser, isAdminRoute, initialAttribution]);

  const handleAuthModalSuccess = useCallback(
    (user, meta = {}) => {
      setAuthModal((prev) => ({ ...prev, open: false }));
      setAuthFallbackUrl(null);
      const label = user?.displayName || user?.email || 'your account';
      showToast(
        meta.created ? `Welcome, ${label}! Account created.` : `Signed in as ${label}`
      );
      if (authResolverRef.current) {
        const resolve = authResolverRef.current;
        authResolverRef.current = null;
        resolve(user);
      }
    },
    [showToast]
  );

  const handleAuthModalClose = useCallback(() => {
    setAuthModal((prev) => ({ ...prev, open: false }));
    if (authResolverRef.current) {
      const resolve = authResolverRef.current;
      authResolverRef.current = null;
      resolve(null);
    }
  }, []);

  const ensureSignedIn = useCallback((options = {}) => {
    if (auth.currentUser) return Promise.resolve(auth.currentUser);
    return new Promise((resolve) => {
      if (authResolverRef.current) {
        authResolverRef.current(null);
      }
      authResolverRef.current = resolve;
      setAuthModal({
        open: true,
        mode: options.mode || 'signin',
        subtitle: options.subtitle || '',
      });
    });
  }, []);

  const handleSignInClick = async (options = {}) => {
    const mode = typeof options === 'string' ? options : options?.mode || 'signin';
    const subtitle = typeof options === 'object' ? options?.subtitle || '' : '';
    const user = await ensureSignedIn({ mode, subtitle });
    if (user) {
      await loadData(user, true);
    }
  };

  const handleSignOutClick = async () => {
    await signOutUser();
    showToast('Signed out');
  };

  const handleChangeRating = (issueId, updatedRating) => {
    setDraftRatings((prev) => ({
      ...prev,
      [issueId]: updatedRating,
    }));
    setHasUnsavedChanges(true);
  };

  const handleResetWeights = () => {
    setDraftRatings((prev) => {
      const next = { ...prev };
      for (const issue of issues) {
        if (next[issue.id]) {
          next[issue.id] = {
            ...next[issue.id],
            weight: issue.default_weight,
          };
        }
      }
      return next;
    });
    setHasUnsavedChanges(true);
    showToast('Restored default issue weights');
  };

  const handleSaveAssessment = async () => {
    setSaving(true);
    try {
      const user = await ensureSignedIn();
      if (!user) return;

      const ratingsPayload = Object.values(draftRatings);
      const res = await api.saveAssessment({
        title: 'Political Issue Evaluation',
        ratings: ratingsPayload,
      });

      setAssessment(res.assessment);
      setHasUnsavedChanges(false);

      const [historyRes, candidatesRes, friendsRes, groupsRes] =
        await Promise.all([
          api.getAssessments(),
          api.getCandidates(res.assessment.id),
          api.getFriends(),
          api.getFriendGroups(),
        ]);
      setHistory(historyRes.assessments || []);
      setCandidates(candidatesRes.candidates || []);
      setFriends(friendsRes.friends || []);
      setFriendGroups(groupsRes.friend_groups || []);

      showToast(
        `Saved! Normalized score: ${Number(
          res.assessment.total_normalized_score
        ).toFixed(1)} / 100`
      );
      setActiveTab('score');
    } catch (err) {
      showToast(err.message || 'Failed to save evaluation');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateIssue = async (issueData) => {
    const user = await ensureSignedIn();
    if (!user) return;
    await api.createIssue(issueData);
    await loadData(user, true);
    showToast('Added issue');
  };

  const handleUpdateIssue = async (id, patch) => {
    const user = await ensureSignedIn();
    if (!user) return;
    try {
      await api.updateIssue(id, patch);
      await loadData(user, true);
      if (Object.keys(patch).length === 1 && typeof patch.active === 'boolean') {
        showToast(
          patch.active
            ? 'Issue is now visible to users'
            : 'Issue hidden from users'
        );
      } else {
        showToast('Updated issue configuration');
      }
    } catch (err) {
      showToast(err.message || 'Unable to update issue');
    }
  };

  const handleDeleteIssue = async (id) => {
    const user = await ensureSignedIn();
    if (!user) return;
    try {
      await api.deleteIssue(id);
      await loadData(user, true);
      showToast('Removed issue');
    } catch (err) {
      showToast(err.message || 'Unable to delete issue');
    }
  };

  const handleCreateCandidate = async (candidateData) => {
    const user = await ensureSignedIn();
    if (!user) return;
    await api.createCandidate(candidateData);
    const candidatesRes = await api.getCandidates(assessment?.id);
    setCandidates(candidatesRes.candidates || []);
    showToast('Added candidate profile');
  };

  const handleDeleteCandidate = async (id) => {
    const user = await ensureSignedIn();
    if (!user) return;
    await api.deleteCandidate(id);
    const candidatesRes = await api.getCandidates(assessment?.id);
    setCandidates(candidatesRes.candidates || []);
    showToast('Removed candidate profile');
  };

  const handleUpdateProfile = async (patch) => {
    const user = await ensureSignedIn();
    if (!user) return;
    const res = await api.updateProfile(patch);
    setProfile(res.profile);
    const [friendsRes, groupsRes] = await Promise.all([
      api.getFriends(),
      api.getFriendGroups(),
    ]);
    setFriends(friendsRes.friends || []);
    setFriendGroups(groupsRes.friend_groups || []);
    showToast('Profile updated');
  };

  const handleConnectFriend = async (shareCode) => {
    const user = await ensureSignedIn();
    if (!user) return;
    try {
      const res = await api.connectFriend(shareCode);
      const friendsRes = await api.getFriends();
      setFriends(friendsRes.friends || []);
      showToast(`Connected with ${res.friend?.display_name || 'friend'}!`);
    } catch (err) {
      showToast(err.message || 'Could not connect with that code');
    }
  };

  const handleRemoveFriend = async (friendUid) => {
    const user = await ensureSignedIn();
    if (!user) return;
    try {
      await api.removeFriend(friendUid);
      const friendsRes = await api.getFriends();
      setFriends(friendsRes.friends || []);
      showToast('Removed friend');
    } catch (err) {
      showToast(err.message || 'Could not remove friend');
    }
  };

  const handleCreateFriendGroup = async (groupData) => {
    const user = await ensureSignedIn();
    if (!user) return;
    await api.createFriendGroup(groupData);
    const groupsRes = await api.getFriendGroups();
    setFriendGroups(groupsRes.friend_groups || []);
    showToast('Created friend group with invite code');
  };

  const handleJoinFriendGroup = async (inviteCode) => {
    const user = await ensureSignedIn();
    if (!user) return;
    try {
      await api.joinFriendGroup(inviteCode);
      const groupsRes = await api.getFriendGroups();
      setFriendGroups(groupsRes.friend_groups || []);
      showToast('Joined friend group');
    } catch (err) {
      showToast(err.message || 'Could not join group');
    }
  };

  const savedScore = assessment?.total_normalized_score;
  const savedTone =
    savedScore !== null && savedScore !== undefined
      ? leaningTone(savedScore)
      : 'center';

  const chipDotColor =
    savedTone === 'left'
      ? 'var(--left-primary)'
      : savedTone === 'right'
      ? 'var(--right-primary)'
      : 'var(--center-primary)';

  const authModalEl = (
    <AuthModal
      open={authModal.open}
      initialMode={authModal.mode}
      subtitle={authModal.subtitle}
      onClose={handleAuthModalClose}
      onSuccess={handleAuthModalSuccess}
    />
  );

  if (isAdminRoute) {
    return (
      <>
        {toast && (
          <div
            className="toast"
            role="status"
            aria-live="polite"
            style={{ position: 'fixed', top: 14, right: 20, zIndex: 100 }}
          >
            <CheckCircle2 size={15} />
            <span>{toast}</span>
          </div>
        )}
        <AdminConsoleView
          authUser={authUser}
          authLoading={!authResolved || loading}
          isAdmin={Boolean(profile?.is_admin)}
          onSignIn={() => handleSignInClick({ mode: 'signin' })}
          onSignOut={handleSignOutClick}
          onExitConsole={closeAdminConsole}
          onToggleIssueVisibility={handleUpdateIssue}
        />
        {authModalEl}
      </>
    );
  }

  return (
    <div className="app-viewport">
      {authModalEl}
      <div className="app-shell">
        <header className="app-header">
          <div className="brand-lockup">
            <div className="brand-mark" aria-hidden="true">
              <Compass size={19} />
            </div>
            <div>
              <h1 className="brand-title">Civic Compass</h1>
              <p className="brand-subtitle">Weighted Political Spectrum</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {profile?.is_admin && (
              <button
                type="button"
                id="header-admin-console-btn"
                className="header-score-chip"
                onClick={openAdminConsole}
                title="Open Web Admin Analytics Console"
                style={{
                  borderColor: 'rgba(35, 108, 78, 0.35)',
                  background: 'var(--success-soft)',
                  color: 'var(--success)',
                }}
              >
                <LayoutDashboard size={13} />
                <span>Console</span>
              </button>
            )}

            {savedScore !== null && savedScore !== undefined && (
              <button
                type="button"
                id="header-score-chip"
                className="header-score-chip"
                onClick={() => setActiveTab('score')}
                title="View your saved normalized score"
              >
                <span
                  className="chip-dot"
                  style={{ backgroundColor: chipDotColor }}
                />
                <span className="mono-stat">{Number(savedScore).toFixed(1)}</span>
              </button>
            )}

            {authUser ? (
              <button
                type="button"
                id="sign-out-btn"
                className="header-score-chip"
                onClick={handleSignOutClick}
                title={`Signed in as ${authUser.email || authUser.displayName}`}
              >
                <LogOut size={13} />
                <span>Sign out</span>
              </button>
            ) : (
              <button
                type="button"
                id="sign-in-btn"
                className="header-score-chip"
                onClick={() => handleSignInClick({ mode: 'signin' })}
              >
                <LogIn size={13} />
                <span>Sign in</span>
              </button>
            )}
          </div>
        </header>

        {toast && (
          <div className="toast" role="status" aria-live="polite">
            <CheckCircle2 size={15} />
            <span>{toast}</span>
          </div>
        )}

        <main className="app-main">
          {invitePreview && !authUser && (
            <section
              className="card"
              style={{
                background: 'var(--left-soft)',
                borderColor: 'var(--left-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <UserPlus
                    size={17}
                    color="var(--left-primary)"
                    style={{ flexShrink: 0, marginTop: 2 }}
                  />
                  <div style={{ fontSize: '0.82rem', lineHeight: 1.4 }}>
                    {invitePreview.type === 'friend' ? (
                      <>
                        <strong>{invitePreview.display_name}</strong> invited
                        you to compare Civic Compass scores. Rate the issues
                        below or sign in now to connect automatically.
                      </>
                    ) : (
                      <>
                        You&apos;re invited to join{' '}
                        <strong>{invitePreview.name}</strong> (
                        {invitePreview.member_count} members). Rate the issues
                        or sign in to join automatically.
                      </>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className="expand-btn"
                  aria-label="Dismiss invite"
                  onClick={clearPendingInvite}
                >
                  <X size={15} />
                </button>
              </div>
              <button
                type="button"
                id="accept-invite-signin-btn"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  handleSignInClick({
                    mode: 'signup',
                    subtitle:
                      invitePreview.type === 'friend'
                        ? `Create an account or sign in to connect with ${invitePreview.display_name}.`
                        : `Create an account or sign in to join ${invitePreview.name}.`,
                  })
                }
              >
                <LogIn size={14} />
                Create Account / Sign In &amp; Connect
              </button>
            </section>
          )}

          {authFallbackUrl && (
            <div className="disclaimer-box" role="alert">
              <ExternalLink size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                Sign-in popups are blocked inside embedded frames.{' '}
                <a
                  href={authFallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontWeight: 700, textDecoration: 'underline' }}
                >
                  Open in Browser to Sign In
                </a>
              </div>
            </div>
          )}

          {loading ? (
            <div className="card empty-state">Loading Civic Compass…</div>
          ) : error ? (
            <div className="card empty-state">
              <p style={{ color: 'var(--right-primary)', marginTop: 0 }}>
                {error}
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => loadData(authUser, false)}
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'rate' && (
                <RateIssuesView
                  issues={issues}
                  draftRatings={draftRatings}
                  onChangeRating={handleChangeRating}
                  onResetWeights={handleResetWeights}
                  onSave={handleSaveAssessment}
                  saving={saving}
                  hasUnsavedChanges={hasUnsavedChanges}
                />
              )}

              {activeTab === 'score' && (
                <ScoreResultsView
                  assessment={assessment}
                  history={history}
                  onNavigateTab={setActiveTab}
                />
              )}

              {activeTab === 'match' && (
                <CandidateMatchView
                  candidates={candidates}
                  issues={issues}
                  assessment={assessment}
                  onCreateCandidate={handleCreateCandidate}
                  onDeleteCandidate={handleDeleteCandidate}
                />
              )}

              {activeTab === 'setup' && (
                <SetupView
                  issues={issues}
                  profile={profile}
                  authUser={authUser}
                  isAdmin={Boolean(profile?.is_admin)}
                  friends={friends}
                  friendGroups={friendGroups}
                  newFriendIds={newFriendIds}
                  onMarkFriendsSeen={markFriendsSeen}
                  onOpenAdminConsole={openAdminConsole}
                  onSignIn={handleSignInClick}
                  onCreateIssue={handleCreateIssue}
                  onUpdateIssue={handleUpdateIssue}
                  onDeleteIssue={handleDeleteIssue}
                  onUpdateProfile={handleUpdateProfile}
                  onConnectFriend={handleConnectFriend}
                  onRemoveFriend={handleRemoveFriend}
                  onCreateFriendGroup={handleCreateFriendGroup}
                  onJoinFriendGroup={handleJoinFriendGroup}
                  onNotify={showToast}
                />
              )}
            </>
          )}
        </main>

        <nav className="bottom-nav" aria-label="Primary navigation">
          <button
            type="button"
            id="nav-tab-rate"
            className={`nav-item ${activeTab === 'rate' ? 'active' : ''}`}
            onClick={() => {
              if (activeTab === 'setup' && newFriendIds.size > 0) markFriendsSeen();
              setActiveTab('rate');
            }}
          >
            <SlidersHorizontal size={20} />
            <span>Rate</span>
          </button>

          <button
            type="button"
            id="nav-tab-score"
            className={`nav-item ${activeTab === 'score' ? 'active' : ''}`}
            onClick={() => {
              if (activeTab === 'setup' && newFriendIds.size > 0) markFriendsSeen();
              setActiveTab('score');
            }}
          >
            <BarChart3 size={20} />
            <span>Score</span>
          </button>

          <button
            type="button"
            id="nav-tab-match"
            className={`nav-item ${activeTab === 'match' ? 'active' : ''}`}
            onClick={() => {
              if (activeTab === 'setup' && newFriendIds.size > 0) markFriendsSeen();
              setActiveTab('match');
            }}
          >
            <Users size={20} />
            <span>Match</span>
          </button>

          <button
            type="button"
            id="nav-tab-setup"
            className={`nav-item ${activeTab === 'setup' ? 'active' : ''}`}
            onClick={() => setActiveTab('setup')}
          >
            <Settings size={20} />
            {newFriendIds.size > 0 && (
              <span className="nav-badge" aria-label={`${newFriendIds.size} new friends`}>
                {newFriendIds.size}
              </span>
            )}
            <span>{profile?.is_admin ? 'Admin' : 'Friends'}</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
