import React, { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Check,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogIn,
  Pencil,
  Plus,
  Share2,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  Sliders,
  X,
} from 'lucide-react';
import SpectrumMeter from './SpectrumMeter';
import { leaningTone } from '../utils/scoring';

export default function SetupView({
  issues,
  profile,
  authUser,
  isAdmin = false,
  friends = [],
  friendGroups = [],
  newFriendIds = new Set(),
  onMarkFriendsSeen,
  onOpenAdminConsole,
  onSignIn,
  onCreateIssue,
  onUpdateIssue,
  onDeleteIssue,
  onUpdateProfile,
  onConnectFriend,
  onRemoveFriend,
  onCreateFriendGroup,
  onJoinFriendGroup,
  onNotify,
}) {
  const [subTab, setSubTab] = useState(isAdmin ? 'issues' : 'friends');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [showNewIssue, setShowNewIssue] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [copiedCode, setCopiedCode] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [groupName, setGroupName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [newIssue, setNewIssue] = useState({
    title: '',
    category: 'Policy',
    summary: '',
    left_label: '',
    right_label: '',
    default_weight: 5,
    source_attribution: '',
  });

  useEffect(() => {
    setDisplayName(profile?.display_name || '');
  }, [profile?.display_name]);

  useEffect(() => {
    setSubTab(isAdmin ? 'issues' : 'friends');
  }, [isAdmin]);

  const visibleCount = useMemo(
    () => issues.filter((i) => i.active).length,
    [issues]
  );
  const hiddenCount = issues.length - visibleCount;

  const filteredIssues = useMemo(() => {
    if (visibilityFilter === 'visible') return issues.filter((i) => i.active);
    if (visibilityFilter === 'hidden') return issues.filter((i) => !i.active);
    return issues;
  }, [issues, visibilityFilter]);

  const shareInviteLink = async ({ param, code, title, text }) => {
    const url = `${window.location.origin}/?${param}=${encodeURIComponent(code)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      onNotify?.('Copied invite link to clipboard!');
    } catch {
      onNotify?.(`Share link: ${url}`);
    }
  };

  const handleCopyCode = async () => {
    if (!profile?.share_code) return;
    try {
      await navigator.clipboard.writeText(profile.share_code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleCreateIssue = async (e) => {
    e.preventDefault();
    if (!isAdmin || !newIssue.title.trim()) return;
    await onCreateIssue({
      title: newIssue.title.trim(),
      category: newIssue.category.trim() || 'Policy',
      summary: newIssue.summary.trim(),
      left_label:
        newIssue.left_label.trim() || 'More government / progressive approach',
      right_label:
        newIssue.right_label.trim() || 'More market / conservative approach',
      default_weight: Number(newIssue.default_weight) || 5,
      source_attribution:
        newIssue.source_attribution.trim() || 'Civic Compass',
      active: true,
    });
    setNewIssue({
      title: '',
      category: 'Policy',
      summary: '',
      left_label: '',
      right_label: '',
      default_weight: 5,
      source_attribution: '',
    });
    setShowNewIssue(false);
  };

  const startEditing = (issue) => {
    if (!isAdmin) return;
    setConfirmDeleteId(null);
    setEditingId(issue.id);
    setEditDraft({
      title: issue.title || '',
      category: issue.category || 'Policy',
      summary: issue.summary || '',
      left_label: issue.left_label || '',
      right_label: issue.right_label || '',
      default_weight: Number(issue.default_weight) || 5,
      position: Number(issue.position) || 1,
      source_attribution: issue.source_attribution || '',
      active: issue.active !== false,
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!isAdmin || !editingId || !editDraft) return;
    setSavingEdit(true);
    try {
      await onUpdateIssue(editingId, {
        title: editDraft.title.trim(),
        category: editDraft.category.trim() || 'Policy',
        summary: editDraft.summary.trim(),
        left_label: editDraft.left_label.trim(),
        right_label: editDraft.right_label.trim(),
        default_weight: Number(editDraft.default_weight) || 5,
        position: Number(editDraft.position) || 1,
        source_attribution: editDraft.source_attribution.trim(),
        active: Boolean(editDraft.active),
      });
      setEditingId(null);
      setEditDraft(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConnectFriendSubmit = async (e) => {
    e.preventDefault();
    if (!friendCodeInput.trim()) return;
    await onConnectFriend(friendCodeInput.trim());
    setFriendCodeInput('');
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    await onCreateFriendGroup({ name: groupName.trim() });
    setGroupName('');
  };

  const handleJoinGroup = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    await onJoinFriendGroup(joinCode.trim());
    setJoinCode('');
  };

  const activeSubTab = isAdmin ? subTab : 'friends';

  return (
    <>
      <div className="section-intro">
        <h2>{isAdmin ? 'Admin & Social' : 'Profile & Friends'}</h2>
        <p>
          {isAdmin
            ? 'Manage which political issues are visible to users, invite friends, or compare scores in private groups.'
            : 'Share your personal invite link with friends—even if they are new to the app—or compare scores in private groups.'}
        </p>
      </div>

      {isAdmin && (
        <div className="subtabs" role="tablist">
          <button
            type="button"
            id="subtab-issues-btn"
            role="tab"
            aria-selected={activeSubTab === 'issues'}
            className={`subtab-btn ${activeSubTab === 'issues' ? 'active' : ''}`}
            onClick={() => {
              if (activeSubTab === 'friends' && newFriendIds.size > 0) {
                onMarkFriendsSeen?.();
              }
              setSubTab('issues');
            }}
          >
            <Sliders size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
            Manage Issues
          </button>
          <button
            type="button"
            id="subtab-friends-btn"
            role="tab"
            aria-selected={activeSubTab === 'friends'}
            className={`subtab-btn ${activeSubTab === 'friends' ? 'active' : ''}`}
            onClick={() => setSubTab('friends')}
          >
            <Users size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
            Friends &amp; Groups
            {newFriendIds.size > 0 && (
              <span className="new-friend-pill">{newFriendIds.size} new</span>
            )}
          </button>
        </div>
      )}

      {isAdmin && activeSubTab === 'issues' ? (
        <>
          <div
            className="card-subtle"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              fontSize: '0.78rem',
              color: 'var(--success)',
              background: 'var(--success-soft)',
              borderColor: 'rgba(35, 108, 78, 0.22)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={16} style={{ flexShrink: 0 }} />
              <span>
                <strong>Admin mode active</strong> — toggle any issue{' '}
                <strong>Visible</strong> or <strong>Hidden</strong> to control
                what regular users see and rate.
              </span>
            </div>
            {onOpenAdminConsole && (
              <button
                type="button"
                id="open-admin-console-banner-btn"
                className="btn btn-primary btn-sm"
                style={{ alignSelf: 'flex-start' }}
                onClick={onOpenAdminConsole}
              >
                <LayoutDashboard size={14} />
                Open Web Analytics Console
              </button>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { key: 'all', label: `All (${issues.length})` },
                { key: 'visible', label: `Visible (${visibleCount})` },
                { key: 'hidden', label: `Hidden (${hiddenCount})` },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  id={`admin-filter-${opt.key}`}
                  className={`scale-toggle-btn ${
                    visibilityFilter === opt.key ? 'active' : ''
                  }`}
                  style={{
                    border: '1px solid var(--border-hairline)',
                    background:
                      visibilityFilter === opt.key
                        ? 'var(--accent-ink)'
                        : 'var(--bg-surface)',
                  }}
                  onClick={() => setVisibilityFilter(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              id="toggle-new-issue-btn"
              className="btn btn-primary btn-sm"
              onClick={() => setShowNewIssue((v) => !v)}
            >
              <Plus size={14} />
              {showNewIssue ? 'Cancel' : 'New Issue'}
            </button>
          </div>

          {showNewIssue && (
            <form className="card form-stack" onSubmit={handleCreateIssue}>
              <h3 style={{ margin: 0, fontSize: '0.96rem' }}>
                Add Political Issue
              </h3>

              <div className="field-row-2">
                <div className="field">
                  <label htmlFor="new-issue-title">Issue Title</label>
                  <input
                    id="new-issue-title"
                    className="input"
                    required
                    placeholder="e.g. Housing & Zoning"
                    value={newIssue.title}
                    onChange={(e) =>
                      setNewIssue({ ...newIssue, title: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor="new-issue-cat">Category</label>
                  <input
                    id="new-issue-cat"
                    className="input"
                    placeholder="Economic, Social..."
                    value={newIssue.category}
                    onChange={(e) =>
                      setNewIssue({ ...newIssue, category: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="new-issue-summary">Neutral Description</label>
                <textarea
                  id="new-issue-summary"
                  className="textarea"
                  placeholder="Describe the policy debate neutrally"
                  value={newIssue.summary}
                  onChange={(e) =>
                    setNewIssue({ ...newIssue, summary: e.target.value })
                  }
                />
              </div>

              <div className="field-row-2">
                <div className="field">
                  <label htmlFor="new-issue-left">Left Anchor (1)</label>
                  <input
                    id="new-issue-left"
                    className="input"
                    required
                    placeholder="e.g. Public housing investment"
                    value={newIssue.left_label}
                    onChange={(e) =>
                      setNewIssue({ ...newIssue, left_label: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor="new-issue-right">Right Anchor (5 / 10)</label>
                  <input
                    id="new-issue-right"
                    className="input"
                    required
                    placeholder="e.g. Deregulate private development"
                    value={newIssue.right_label}
                    onChange={(e) =>
                      setNewIssue({ ...newIssue, right_label: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="new-issue-source">Source Attribution (optional)</label>
                <input
                  id="new-issue-source"
                  className="input"
                  placeholder="e.g. Pew Research Center"
                  value={newIssue.source_attribution}
                  onChange={(e) =>
                    setNewIssue({
                      ...newIssue,
                      source_attribution: e.target.value,
                    })
                  }
                />
              </div>

              <div className="field">
                <label htmlFor="new-issue-weight">
                  Default Weight ({newIssue.default_weight} / 10)
                </label>
                <input
                  id="new-issue-weight"
                  type="range"
                  min={1}
                  max={10}
                  value={newIssue.default_weight}
                  className="weight-slider"
                  onChange={(e) =>
                    setNewIssue({
                      ...newIssue,
                      default_weight: Number(e.target.value),
                    })
                  }
                />
              </div>

              <button
                type="submit"
                id="create-issue-submit-btn"
                className="btn btn-primary"
              >
                Publish Issue
              </button>
            </form>
          )}

          {filteredIssues.length === 0 ? (
            <div className="card empty-state">
              No {visibilityFilter} issues found.
            </div>
          ) : (
            filteredIssues.map((issue) => {
              const isEditing = editingId === issue.id && editDraft;

              if (isEditing) {
                return (
                  <form
                    key={issue.id}
                    className="card form-stack"
                    onSubmit={handleSaveEdit}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <h3 style={{ margin: 0, fontSize: '0.95rem' }}>
                        Edit Issue
                      </h3>
                      <button
                        type="button"
                        className="expand-btn"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft(null);
                        }}
                      >
                        <X size={15} />
                        Cancel
                      </button>
                    </div>

                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(editDraft.active)}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            active: e.target.checked,
                          })
                        }
                      />
                      Visible to users
                    </label>

                    <div className="field-row-2">
                      <div className="field">
                        <label>Title</label>
                        <input
                          className="input"
                          required
                          value={editDraft.title}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, title: e.target.value })
                          }
                        />
                      </div>
                      <div className="field">
                        <label>Category</label>
                        <input
                          className="input"
                          required
                          value={editDraft.category}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              category: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label>Neutral Description</label>
                      <textarea
                        className="textarea"
                        value={editDraft.summary}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, summary: e.target.value })
                        }
                      />
                    </div>

                    <div className="field-row-2">
                      <div className="field">
                        <label>Left Anchor (1)</label>
                        <input
                          className="input"
                          required
                          value={editDraft.left_label}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              left_label: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="field">
                        <label>Right Anchor (5 / 10)</label>
                        <input
                          className="input"
                          required
                          value={editDraft.right_label}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              right_label: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="field-row-2">
                      <div className="field">
                        <label>Display Order</label>
                        <input
                          type="number"
                          min={1}
                          max={999}
                          className="input"
                          value={editDraft.position}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              position: Number(e.target.value),
                            })
                          }
                        />
                      </div>
                      <div className="field">
                        <label>Source Attribution</label>
                        <input
                          className="input"
                          value={editDraft.source_attribution}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              source_attribution: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label>
                        Default Weight ({editDraft.default_weight} / 10)
                      </label>
                      <input
                        type="range"
                        min={1}
                        max={10}
                        value={editDraft.default_weight}
                        className="weight-slider"
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            default_weight: Number(e.target.value),
                          })
                        }
                      />
                    </div>

                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={savingEdit}
                    >
                      {savingEdit ? 'Saving…' : 'Save Changes'}
                    </button>
                  </form>
                );
              }

              return (
                <div
                  key={issue.id}
                  className="card"
                  style={{ opacity: issue.active ? 1 : 0.65 }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 10,
                    }}
                  >
                    <div>
                      <span className="issue-category">
                        #{issue.position} · {issue.category}
                      </span>
                      <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>
                        {issue.title}
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        flexShrink: 0,
                      }}
                    >
                      <button
                        type="button"
                        id={`toggle-visibility-${issue.id}`}
                        role="switch"
                        aria-checked={Boolean(issue.active)}
                        title={
                          issue.active
                            ? 'Hide issue from users'
                            : 'Show issue to users'
                        }
                        onClick={() =>
                          onUpdateIssue(issue.id, { active: !issue.active })
                        }
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '5px 10px',
                          borderRadius: '999px',
                          border: issue.active
                            ? '1px solid rgba(35, 108, 78, 0.3)'
                            : '1px solid var(--border-strong)',
                          background: issue.active
                            ? 'var(--success-soft)'
                            : 'var(--bg-subtle)',
                          color: issue.active
                            ? 'var(--success)'
                            : 'var(--ink-muted)',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {issue.active ? <Eye size={13} /> : <EyeOff size={13} />}
                        {issue.active ? 'Visible' : 'Hidden'}
                      </button>

                      <button
                        type="button"
                        className="expand-btn"
                        title={`Edit ${issue.title}`}
                        onClick={() => startEditing(issue)}
                      >
                        <Pencil size={15} />
                      </button>

                      {confirmDeleteId === issue.id ? (
                        <button
                          type="button"
                          className="btn btn-danger-ghost"
                          style={{
                            fontWeight: 700,
                            background: 'var(--right-soft)',
                          }}
                          onClick={() => {
                            setConfirmDeleteId(null);
                            onDeleteIssue(issue.id);
                          }}
                        >
                          Confirm?
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-danger-ghost"
                          aria-label={`Delete ${issue.title}`}
                          onClick={() => setConfirmDeleteId(issue.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="weight-row" style={{ marginTop: 10 }}>
                    <span className="weight-label">Default Weight</span>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={issue.default_weight}
                      className="weight-slider"
                      onChange={(e) =>
                        onUpdateIssue(issue.id, {
                          default_weight: Number(e.target.value),
                        })
                      }
                    />
                    <span className="weight-badge">{issue.default_weight}×</span>
                  </div>
                </div>
              );
            })
          )}
        </>
      ) : !authUser ? (
        <section className="card empty-state form-stack">
          <Users size={28} style={{ margin: '0 auto', opacity: 0.6 }} />
          <p style={{ margin: 0 }}>
            Sign in or create an account with Google, Apple, Facebook, or email
            to get your personal share link, invite friends, and compare scores
            side by side.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ margin: '0 auto' }}
            onClick={onSignIn}
          >
            <LogIn size={14} />
            Sign In or Create Account
          </button>
        </section>
      ) : (
        <>
          {/* Profile & Personal Share Link */}
          <section className="card form-stack">
            <h3 style={{ margin: 0, fontSize: '0.98rem' }}>Your Profile</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                aria-label="Display name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Display Name"
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onUpdateProfile({ display_name: displayName })}
              >
                Update
              </button>
            </div>

            <div>
              <div
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  color: 'var(--ink-secondary)',
                  marginBottom: 6,
                }}
              >
                Invite a Friend (Works for New &amp; Existing Users)
              </div>
              <div className="share-code-box">
                <span className="share-code-value">
                  {profile?.share_code || 'Loading…'}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    id="copy-personal-code-btn"
                    className="btn btn-secondary btn-sm"
                    onClick={handleCopyCode}
                  >
                    {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                    {copiedCode ? 'Copied' : 'Code'}
                  </button>
                  <button
                    type="button"
                    id="share-personal-invite-btn"
                    className="btn btn-primary btn-sm"
                    disabled={!profile?.share_code}
                    onClick={() =>
                      shareInviteLink({
                        param: 'invite',
                        code: profile.share_code,
                        title: 'Compare Civic Compass Scores',
                        text: `Rate your political issue priorities on Civic Compass and compare scores with ${
                          profile.display_name || 'me'
                        }:`,
                      })
                    }
                  >
                    <Share2 size={14} />
                    Share Link
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Add 1-on-1 Friend by Code */}
          <form className="card form-stack" onSubmit={handleConnectFriendSubmit}>
            <h3 style={{ margin: 0, fontSize: '0.98rem' }}>
              <UserPlus
                size={15}
                style={{ marginRight: 6, verticalAlign: 'middle' }}
              />
              Add Friend by Share Code
            </h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="connect-friend-code-input"
                className="input"
                placeholder="e.g. CC-7K9P2M"
                value={friendCodeInput}
                onChange={(e) => setFriendCodeInput(e.target.value)}
              />
              <button
                type="submit"
                id="connect-friend-btn"
                className="btn btn-primary btn-sm"
              >
                Connect
              </button>
            </div>
          </form>

          {/* 1-on-1 Friends List & Score Comparison */}
          <section className="card form-stack">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '0.98rem' }}>
                Your Friends ({friends.length})
              </h3>
              {newFriendIds.size > 0 && (
                <button
                  type="button"
                  id="mark-friends-seen-btn"
                  className="expand-btn"
                  onClick={() => onMarkFriendsSeen?.()}
                >
                  Mark seen
                </button>
              )}
            </div>

            {friends.length === 0 ? (
              <p
                style={{
                  margin: 0,
                  fontSize: '0.8rem',
                  color: 'var(--ink-secondary)',
                  lineHeight: 1.45,
                }}
              >
                No friends connected yet. Tap <strong>Share Link</strong> above
                to invite someone via text or email, or enter their{' '}
                <code>CC-XXXXXX</code> code.
              </p>
            ) : (
              friends.map((friend) => (
                <div
                  key={friend.user_id}
                  style={{
                    paddingTop: 10,
                    borderTop: '1px solid var(--border-hairline)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                        {friend.display_name}
                        {newFriendIds.has(friend.user_id) && (
                          <span className="new-friend-pill">New</span>
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: 'var(--ink-secondary)',
                        }}
                      >
                        {friend.latest_normalized_score !== null ? (
                          <span
                            className={`leaning-${leaningTone(
                              friend.latest_normalized_score
                            )}`}
                            style={{ fontWeight: 600 }}
                          >
                            {Number(friend.latest_normalized_score).toFixed(1)}{' '}
                            / 100 · {friend.leaning_label}
                          </span>
                        ) : (
                          'Has not saved an evaluation yet'
                        )}
                      </div>
                    </div>

                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                    >
                      {friend.alignment_pct !== null && (
                        <span
                          className={`alignment-pill ${
                            friend.alignment_pct >= 75 ? 'high' : ''
                          }`}
                          style={{ fontSize: '0.78rem', padding: '4px 8px' }}
                        >
                          {Number(friend.alignment_pct).toFixed(0)}% overlap
                        </span>
                      )}
                      <button
                        type="button"
                        className="btn btn-danger-ghost"
                        aria-label={`Remove ${friend.display_name}`}
                        onClick={() => onRemoveFriend(friend.user_id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {friend.latest_normalized_score !== null && (
                    <SpectrumMeter
                      normalizedScore={friend.latest_normalized_score}
                      showAxis={false}
                    />
                  )}
                </div>
              ))
            )}
          </section>

          {/* Create Friend Group */}
          <form className="card form-stack" onSubmit={handleCreateGroup}>
            <h3 style={{ margin: 0, fontSize: '0.98rem' }}>
              Create a Friend Group
            </h3>
            <p
              style={{
                margin: 0,
                fontSize: '0.8rem',
                color: 'var(--ink-secondary)',
                lineHeight: 1.45,
              }}
            >
              Start a private group to generate a shareable group invite link
              and compare scores across multiple friends.
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="new-group-name-input"
                className="input"
                placeholder="e.g. Civic Book Club"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
              />
              <button
                type="submit"
                id="create-group-btn"
                className="btn btn-primary btn-sm"
              >
                Create
              </button>
            </div>
          </form>

          {/* Join Friend Group */}
          <form className="card form-stack" onSubmit={handleJoinGroup}>
            <h3 style={{ margin: 0, fontSize: '0.98rem' }}>
              Join Group with Invite Code
            </h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="join-group-code-input"
                className="input"
                placeholder="e.g. GRP-A1B2C"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
              />
              <button
                type="submit"
                id="join-group-btn"
                className="btn btn-secondary btn-sm"
              >
                Join
              </button>
            </div>
          </form>

          {/* Friend Groups List */}
          {friendGroups.map((group) => (
            <section key={group.id} className="card form-stack">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 8,
                }}
              >
                <div>
                  <h4 style={{ margin: 0, fontSize: '0.95rem' }}>{group.name}</h4>
                  <span className="mono-stat">
                    Invite: {group.invite_code}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {group.average_normalized_score !== null && (
                    <span
                      className="alignment-pill"
                      style={{ fontSize: '0.78rem', padding: '4px 8px' }}
                    >
                      Avg {Number(group.average_normalized_score).toFixed(1)}
                    </span>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      shareInviteLink({
                        param: 'join',
                        code: group.invite_code,
                        title: `Join ${group.name} on Civic Compass`,
                        text: `Join "${group.name}" on Civic Compass to compare political issue scores:`,
                      })
                    }
                  >
                    <Share2 size={13} />
                    Share
                  </button>
                </div>
              </div>

              {group.average_normalized_score !== null && (
                <SpectrumMeter
                  normalizedScore={group.average_normalized_score}
                  showAxis={false}
                />
              )}

              <div>
                {(group.members || []).map((m) => (
                  <div key={m.user_id} className="group-member-row">
                    <span>
                      <strong>{m.display_name}</strong>
                      {m.is_current_user ? ' (You)' : ''}
                    </span>
                    <span
                      className={`mono-stat leaning-${leaningTone(
                        m.latest_normalized_score ?? 50
                      )}`}
                    >
                      {m.latest_normalized_score !== null
                        ? `${Number(m.latest_normalized_score).toFixed(1)} · ${
                            m.leaning_label
                          }`
                        : 'Not rated yet'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </>
  );
}
