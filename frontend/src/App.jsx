import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  BarChart3,
  CheckCircle2,
  Compass,
  ExternalLink,
  LogIn,
  LogOut,
  Settings,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { api } from './api/client';
import {
  auth,
  getStandaloneUrl,
  signInWithGoogle,
  signOutUser,
  subscribeUserData,
} from './firebase';
import RateIssuesView from './components/RateIssuesView';
import ScoreResultsView from './components/ScoreResultsView';
import CandidateMatchView from './components/CandidateMatchView';
import SetupView from './components/SetupView';
import { leaningTone } from './utils/scoring';

export default function App() {
  const [activeTab, setActiveTab] = useState('rate');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const [authUser, setAuthUser] = useState(null);
  const [authFallbackUrl, setAuthFallbackUrl] = useState(null);

  const [profile, setProfile] = useState(null);
  const [issues, setIssues] = useState([]);
  const [assessment, setAssessment] = useState(null);
  const [history, setHistory] = useState([]);
  const [candidates, setCandidates] = useState([]);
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
          const [profileRes, currentRes, historyRes, groupsRes] = await Promise.all([
            api.getProfile(),
            api.getCurrentAssessment(),
            api.getAssessments(),
            api.getFriendGroups(),
          ]);
          const currentAssessment = currentRes.assessment || null;
          setProfile(profileRes.profile);
          setAssessment(currentAssessment);
          setHistory(historyRes.assessments || []);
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

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      if (user) setAuthFallbackUrl(null);
      loadData(user, false);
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
      }
    );

    return () => {
      unsubAuth();
      unsubLive();
    };
  }, [loadData]);

  const ensureSignedIn = async () => {
    if (auth.currentUser) return auth.currentUser;
    const res = await signInWithGoogle();
    if (res.redirected) return null;
    if (res.user) {
      setAuthFallbackUrl(null);
      showToast(`Signed in as ${res.user.displayName || res.user.email}`);
      return res.user;
    }
    if (res.needsExternalBrowser) {
      setAuthFallbackUrl(res.standaloneUrl || getStandaloneUrl());
      showToast('Open in a browser tab to complete Google Sign-In');
    } else if (res.error) {
      showToast(res.error);
    }
    return null;
  };

  const handleSignInClick = async () => {
    const user = await ensureSignedIn();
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

      const [historyRes, candidatesRes, groupsRes] = await Promise.all([
        api.getAssessments(),
        api.getCandidates(res.assessment.id),
        api.getFriendGroups(),
      ]);
      setHistory(historyRes.assessments || []);
      setCandidates(candidatesRes.candidates || []);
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
    showToast('Added custom issue');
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
      showToast('Removed custom issue');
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
    const groupsRes = await api.getFriendGroups();
    setFriendGroups(groupsRes.friend_groups || []);
    showToast('Profile updated');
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

  return (
    <div className="app-viewport">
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
                onClick={handleSignInClick}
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
                  friendGroups={friendGroups}
                  onSignIn={handleSignInClick}
                  onCreateIssue={handleCreateIssue}
                  onUpdateIssue={handleUpdateIssue}
                  onDeleteIssue={handleDeleteIssue}
                  onUpdateProfile={handleUpdateProfile}
                  onCreateFriendGroup={handleCreateFriendGroup}
                  onJoinFriendGroup={handleJoinFriendGroup}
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
            onClick={() => setActiveTab('rate')}
          >
            <SlidersHorizontal size={20} />
            <span>Rate</span>
          </button>

          <button
            type="button"
            id="nav-tab-score"
            className={`nav-item ${activeTab === 'score' ? 'active' : ''}`}
            onClick={() => setActiveTab('score')}
          >
            <BarChart3 size={20} />
            <span>Score</span>
          </button>

          <button
            type="button"
            id="nav-tab-match"
            className={`nav-item ${activeTab === 'match' ? 'active' : ''}`}
            onClick={() => setActiveTab('match')}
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
            <span>{profile?.is_admin ? 'Admin' : 'Friends'}</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
