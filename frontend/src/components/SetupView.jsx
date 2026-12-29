import React, { useEffect, useState } from 'react';
import {
  Copy,
  Check,
  LogIn,
  Plus,
  Trash2,
  Users,
  Sliders,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import SpectrumMeter from './SpectrumMeter';
import { leaningTone } from '../utils/scoring';

export default function SetupView({
  issues,
  profile,
  authUser,
  friendGroups,
  onSignIn,
  onCreateIssue,
  onUpdateIssue,
  onDeleteIssue,
  onUpdateProfile,
  onCreateFriendGroup,
  onJoinFriendGroup,
}) {
  const [subTab, setSubTab] = useState('issues');
  const [showNewIssue, setShowNewIssue] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [groupName, setGroupName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [newIssue, setNewIssue] = useState({
    title: '',
    category: 'Policy',
    summary: '',
    left_label: '',
    right_label: '',
    default_weight: 5,
    source_attribution: 'Custom Issue',
  });

  useEffect(() => {
    setDisplayName(profile?.display_name || '');
  }, [profile?.display_name]);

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
    if (!newIssue.title.trim()) return;
    await onCreateIssue({
      ...newIssue,
      title: newIssue.title.trim(),
      left_label: newIssue.left_label.trim() || 'More government / progressive approach',
      right_label: newIssue.right_label.trim() || 'More market / conservative approach',
      default_weight: Number(newIssue.default_weight) || 5,
      active: true,
    });
    setNewIssue({
      title: '',
      category: 'Policy',
      summary: '',
      left_label: '',
      right_label: '',
      default_weight: 5,
      source_attribution: 'Custom Issue',
    });
    setShowNewIssue(false);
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

  return (
    <>
      <div className="section-intro">
        <h2>Configure &amp; Social</h2>
        <p>
          Manage your political issue list and weights, or create and join
          friend groups for side-by-side spectrum comparisons.
        </p>
      </div>

      <div className="subtabs" role="tablist">
        <button
          type="button"
          id="subtab-issues-btn"
          role="tab"
          aria-selected={subTab === 'issues'}
          className={`subtab-btn ${subTab === 'issues' ? 'active' : ''}`}
          onClick={() => setSubTab('issues')}
        >
          <Sliders size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
          Configurable Issues
        </button>
        <button
          type="button"
          id="subtab-friends-btn"
          role="tab"
          aria-selected={subTab === 'friends'}
          className={`subtab-btn ${subTab === 'friends' ? 'active' : ''}`}
          onClick={() => setSubTab('friends')}
        >
          <Users size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
          Friends &amp; Groups
        </button>
      </div>

      {subTab === 'issues' ? (
        <>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span className="mono-stat">
              {issues.filter((i) => i.active).length} active / {issues.length} total
            </span>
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
                Add Custom Political Issue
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
                Save New Issue
              </button>
            </form>
          )}

          {issues.map((issue) => (
            <div
              key={issue.id}
              className="card"
              style={{ opacity: issue.active ? 1 : 0.62 }}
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
                  <span className="issue-category">{issue.category}</span>
                  <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>
                    {issue.title}
                    {issue.isDefault && (
                      <span className="sample-tag">Built-in</span>
                    )}
                  </div>
                </div>

                {!issue.isDefault && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button
                      type="button"
                      className="expand-btn"
                      title={issue.active ? 'Disable issue' : 'Enable issue'}
                      onClick={() =>
                        onUpdateIssue(issue.id, { active: !issue.active })
                      }
                    >
                      {issue.active ? (
                        <ToggleRight size={22} color="var(--success)" />
                      ) : (
                        <ToggleLeft size={22} color="var(--ink-muted)" />
                      )}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-ghost"
                      aria-label={`Delete ${issue.title}`}
                      onClick={() => onDeleteIssue(issue.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>

              <div className="weight-row" style={{ marginTop: 10 }}>
                <span className="weight-label">Default Weight</span>
                {issue.isDefault ? (
                  <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                    Customize per evaluation on the Rate tab
                  </span>
                ) : (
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
                )}
                <span className="weight-badge">{issue.default_weight}×</span>
              </div>
            </div>
          ))}
        </>
      ) : !authUser ? (
        <section className="card empty-state form-stack">
          <Users size={28} style={{ margin: '0 auto', opacity: 0.6 }} />
          <p style={{ margin: 0 }}>
            Sign in with Google to get your personal share code, save
            evaluations, and compare scores with friends in private groups.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ margin: '0 auto' }}
            onClick={onSignIn}
          >
            <LogIn size={14} />
            Sign in with Google
          </button>
        </section>
      ) : (
        <>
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
                Personal Friend Share Code
              </div>
              <div className="share-code-box">
                <span className="share-code-value">
                  {profile?.share_code || 'Loading…'}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCopyCode}
                >
                  {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                  {copiedCode ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          </section>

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
              Start a private group to generate an invite code and compare
              normalized spectrum scores with friends.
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

          <form className="card form-stack" onSubmit={handleJoinGroup}>
            <h3 style={{ margin: 0, fontSize: '0.98rem' }}>
              Join with Invite Code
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

          {friendGroups.map((group) => (
            <section key={group.id} className="card form-stack">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <h4 style={{ margin: 0, fontSize: '0.95rem' }}>{group.name}</h4>
                  <span className="mono-stat">
                    Invite: {group.invite_code}
                  </span>
                </div>
                {group.average_normalized_score !== null && (
                  <span className="alignment-pill">
                    Avg {Number(group.average_normalized_score).toFixed(1)}
                  </span>
                )}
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
