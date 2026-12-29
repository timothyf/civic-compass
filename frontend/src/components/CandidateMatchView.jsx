import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Info,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { leaningTone } from '../utils/scoring';

export default function CandidateMatchView({
  candidates,
  issues,
  assessment,
  onCreateCandidate,
  onDeleteCandidate,
}) {
  const [expandedId, setExpandedId] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    affiliation_label: '',
    office: '',
    bio: '',
    source_url: '',
    positions: {},
  });

  const activeIssues = issues.filter((i) => i.active);

  const openAddForm = () => {
    const initialPositions = {};
    for (const issue of activeIssues) {
      initialPositions[issue.id] = 50;
    }
    setForm({
      name: '',
      affiliation_label: '',
      office: '',
      bio: '',
      source_url: '',
      positions: initialPositions,
    });
    setShowAddForm(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSubmitting(true);
    try {
      const positionsPayload = activeIssues.map((issue) => ({
        issue_id: issue.id,
        normalized_score: Number(form.positions[issue.id] ?? 50),
        position_summary: '',
      }));
      await onCreateCandidate({
        name: form.name.trim(),
        affiliation_label: form.affiliation_label.trim() || 'Independent / Custom',
        office: form.office.trim() || 'Configured Candidate',
        bio: form.bio.trim(),
        source_url: form.source_url.trim(),
        positions: positionsPayload,
      });
      setShowAddForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 10,
        }}
      >
        <div className="section-intro">
          <h2>Platform Alignment</h2>
          <p>
            Weighted issue overlap between your saved normalized ratings and
            configurable candidate or platform profiles.
          </p>
        </div>

        <button
          type="button"
          id="open-add-candidate-btn"
          className="btn btn-secondary btn-sm"
          onClick={showAddForm ? () => setShowAddForm(false) : openAddForm}
          style={{ flexShrink: 0, marginTop: 4 }}
        >
          {showAddForm ? <X size={14} /> : <Plus size={14} />}
          {showAddForm ? 'Close' : 'Add'}
        </button>
      </div>

      {/* Nonpartisan Transparency Notice */}
      <div className="disclaimer-box">
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          Built-in profiles are <strong>illustrative platform templates</strong>{' '}
          (not real politicians) to demonstrate weighted alignment math without
          assigning subjective ratings to real candidates. Use{' '}
          <strong>+ Add</strong> to enter verified positions from official
          campaign platforms or nonpartisan voter guides.
        </div>
      </div>

      {/* Add Custom Candidate Form */}
      {showAddForm && (
        <form className="card form-stack" onSubmit={handleCreate}>
          <h3 style={{ margin: 0, fontSize: '0.98rem' }}>
            Add Configurable Candidate Profile
          </h3>
          <div className="field">
            <label htmlFor="cand-name">Candidate or Platform Name</label>
            <input
              id="cand-name"
              className="input"
              required
              placeholder="e.g. Jane Doe (District 4)"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="field-row-2">
            <div className="field">
              <label htmlFor="cand-affiliation">Affiliation</label>
              <input
                id="cand-affiliation"
                className="input"
                placeholder="Party or Independent"
                value={form.affiliation_label}
                onChange={(e) =>
                  setForm({ ...form, affiliation_label: e.target.value })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="cand-office">Office / Race</label>
              <input
                id="cand-office"
                className="input"
                placeholder="e.g. U.S. House"
                value={form.office}
                onChange={(e) => setForm({ ...form, office: e.target.value })}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="cand-source">Source URL (optional)</label>
            <input
              id="cand-source"
              type="url"
              className="input"
              placeholder="https://ballotpedia.org/..."
              value={form.source_url}
              onChange={(e) => setForm({ ...form, source_url: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="cand-bio">Platform Summary</label>
            <textarea
              id="cand-bio"
              className="textarea"
              placeholder="Brief factual summary of stated policy priorities"
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />
          </div>

          <div className="field">
            <label>Issue Positions (0 = Left anchor · 100 = Right anchor)</label>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                maxHeight: 230,
                overflowY: 'auto',
                padding: '8px 10px',
                background: 'var(--bg-subtle)',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              {activeIssues.map((issue) => {
                const val = form.positions[issue.id] ?? 50;
                return (
                  <div key={issue.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                      }}
                    >
                      <span>{issue.title}</span>
                      <span className="mono-stat">{val}/100</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={val}
                      className="weight-slider"
                      onChange={(e) =>
                        setForm({
                          ...form,
                          positions: {
                            ...form.positions,
                            [issue.id]: Number(e.target.value),
                          },
                        })
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            id="submit-candidate-btn"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Saving Profile…' : 'Save Candidate Profile'}
          </button>
        </form>
      )}

      {/* Candidate Comparison List */}
      {candidates.length === 0 ? (
        <div className="card empty-state">
          No candidate profiles configured yet. Tap <strong>Add</strong> above
          to create one.
        </div>
      ) : (
        candidates.map((cand) => {
          const alignment =
            cand.alignment_pct !== null && cand.alignment_pct !== undefined
              ? Number(cand.alignment_pct)
              : null;
          const isExpanded = expandedId === cand.id;
          const isHigh = alignment !== null && alignment >= 75;

          return (
            <article
              key={cand.id}
              className="candidate-card"
              id={`candidate-card-${cand.id}`}
            >
              <div className="candidate-header">
                <div>
                  <h3 className="candidate-name">
                    {cand.name}
                    {cand.is_sample && (
                      <span className="sample-tag">Sample Template</span>
                    )}
                  </h3>
                  <p className="candidate-sub">
                    {cand.affiliation_label}
                    {cand.office ? ` · ${cand.office}` : ''}
                  </p>
                </div>

                {alignment !== null ? (
                  <div className={`alignment-pill ${isHigh ? 'high' : ''}`}>
                    {alignment.toFixed(1)}% match
                  </div>
                ) : (
                  <div className="alignment-pill">—</div>
                )}
              </div>

              {alignment !== null && (
                <div className="alignment-bar-bg">
                  <div
                    className={`alignment-bar-fill ${isHigh ? 'high' : ''}`}
                    style={{ width: `${Math.min(Math.max(alignment, 2), 100)}%` }}
                  />
                </div>
              )}

              {cand.bio && (
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.82rem',
                    lineHeight: 1.45,
                    color: 'var(--ink-secondary)',
                  }}
                >
                  {cand.bio}
                </p>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <button
                  type="button"
                  className="expand-btn"
                  onClick={() => setExpandedId(isExpanded ? null : cand.id)}
                >
                  {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  {isExpanded ? 'Hide issue comparison' : 'Issue-by-issue comparison'}
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {cand.source_url && (
                    <a
                      href={cand.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="expand-btn"
                      style={{ textDecoration: 'none' }}
                    >
                      Source <ExternalLink size={12} />
                    </a>
                  )}
                  {!cand.is_sample && (
                    <button
                      type="button"
                      className="btn btn-danger-ghost"
                      onClick={() => onDeleteCandidate(cand.id)}
                      aria-label={`Delete ${cand.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>

              {isExpanded && (
                <div
                  style={{
                    borderTop: '1px solid var(--border-hairline)',
                    paddingTop: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  {(cand.issue_comparisons || []).map((cmp) => (
                    <div
                      key={cmp.issue_id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                        fontSize: '0.78rem',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <strong>{cmp.issue_title}</strong>
                        <span className="mono-stat">
                          {cmp.issue_alignment_pct !== null
                            ? `${Number(cmp.issue_alignment_pct).toFixed(0)}% aligned`
                            : `Pos: ${Number(cmp.candidate_normalized_score).toFixed(0)}`}
                        </span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          color: 'var(--ink-muted)',
                          fontSize: '0.72rem',
                        }}
                      >
                        <span>
                          Profile:{' '}
                          <strong
                            className={`leaning-${leaningTone(
                              cmp.candidate_normalized_score
                            )}`}
                          >
                            {Number(cmp.candidate_normalized_score).toFixed(0)}
                          </strong>
                        </span>
                        {cmp.user_normalized_score !== null && (
                          <span>
                            You:{' '}
                            <strong
                              className={`leaning-${leaningTone(
                                cmp.user_normalized_score
                              )}`}
                            >
                              {Number(cmp.user_normalized_score).toFixed(0)}
                            </strong>{' '}
                            (wt {cmp.weight}×)
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                  {!assessment?.ratings?.length && (
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                      Save an assessment on the Rate tab to see personalized
                      alignment percentages.
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })
      )}
    </>
  );
}
