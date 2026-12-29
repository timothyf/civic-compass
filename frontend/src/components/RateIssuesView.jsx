import React, { useMemo, useState } from 'react';
import { Check, RotateCcw, Save, SlidersHorizontal } from 'lucide-react';
import SpectrumMeter from './SpectrumMeter';
import {
  computeLiveSummary,
  convertScoreBetweenScales,
  leaningTone,
  normalizeScore,
} from '../utils/scoring';

export default function RateIssuesView({
  issues,
  draftRatings,
  onChangeRating,
  onResetWeights,
  onSave,
  saving,
  hasUnsavedChanges,
}) {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const activeIssues = useMemo(
    () => issues.filter((issue) => issue.active),
    [issues]
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(activeIssues.map((i) => i.category)));
    return ['All', ...unique];
  }, [activeIssues]);

  const filteredIssues = useMemo(() => {
    if (selectedCategory === 'All') return activeIssues;
    return activeIssues.filter((i) => i.category === selectedCategory);
  }, [activeIssues, selectedCategory]);

  const liveSummary = useMemo(
    () => computeLiveSummary(draftRatings),
    [draftRatings]
  );

  const handleScaleChange = (issueId, newScale) => {
    const current = draftRatings[issueId];
    if (!current || current.scale_max === newScale) return;
    const mappedRaw = convertScoreBetweenScales(
      current.raw_score,
      current.scale_max,
      newScale
    );
    onChangeRating(issueId, {
      ...current,
      scale_max: newScale,
      raw_score: mappedRaw,
    });
  };

  return (
    <>
      <div className="section-intro">
        <h2>Rate Political Issues</h2>
        <p>
          Choose a <strong>1–5</strong> or <strong>1–10</strong> scale for each
          issue and adjust its weight. Saving normalizes every score onto a
          common 0–100 Left-to-Right scale.
        </p>
      </div>

      {/* Live Preview Spectrum */}
      <section className="live-summary-card" aria-label="Live weighted estimate">
        <div className="live-summary-row">
          <span className={`leaning-label leaning-${liveSummary.tone}`}>
            {liveSummary.label}
          </span>
          <span className="mono-stat">
            {liveSummary.totalNormalized.toFixed(1)} / 100
          </span>
        </div>
        <SpectrumMeter normalizedScore={liveSummary.totalNormalized} />
      </section>

      {/* Category Filter Strip + Reset Weights */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              id={`filter-cat-${cat.toLowerCase().replace(/\s+/g, '-')}`}
              className={`scale-toggle-btn ${
                selectedCategory === cat ? 'active' : ''
              }`}
              style={{
                border: '1px solid var(--border-hairline)',
                background:
                  selectedCategory === cat
                    ? 'var(--accent-ink)'
                    : 'var(--bg-surface)',
              }}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          id="reset-default-weights-btn"
          className="expand-btn"
          onClick={onResetWeights}
          title="Restore default weights for all issues"
        >
          <RotateCcw size={13} />
          Default weights
        </button>
      </div>

      {/* Issue Cards */}
      {filteredIssues.length === 0 ? (
        <div className="card empty-state">
          No active issues in this category. Add or enable issues in the Setup
          tab.
        </div>
      ) : (
        filteredIssues.map((issue) => {
          const rating = draftRatings[issue.id] || {
            issue_id: issue.id,
            raw_score: 3,
            scale_max: 5,
            weight: issue.default_weight,
          };
          const scaleValues = Array.from(
            { length: rating.scale_max },
            (_, idx) => idx + 1
          );
          const norm = normalizeScore(rating.raw_score, rating.scale_max);
          const tone = leaningTone(norm);

          return (
            <article
              key={issue.id}
              className="issue-card"
              id={`issue-card-${issue.id}`}
            >
              <div className="issue-card-top">
                <div>
                  <span className="issue-category">{issue.category}</span>
                  <h3 className="issue-title">{issue.title}</h3>
                  {issue.summary && (
                    <p className="issue-summary">{issue.summary}</p>
                  )}
                </div>

                {/* Per-Issue Scale Toggle (1-5 vs 1-10) */}
                <div
                  className="scale-toggle"
                  role="group"
                  aria-label={`Rating scale for ${issue.title}`}
                >
                  <button
                    type="button"
                    id={`scale-5-issue-${issue.id}`}
                    className={`scale-toggle-btn ${
                      rating.scale_max === 5 ? 'active' : ''
                    }`}
                    onClick={() => handleScaleChange(issue.id, 5)}
                  >
                    1–5
                  </button>
                  <button
                    type="button"
                    id={`scale-10-issue-${issue.id}`}
                    className={`scale-toggle-btn ${
                      rating.scale_max === 10 ? 'active' : ''
                    }`}
                    onClick={() => handleScaleChange(issue.id, 10)}
                  >
                    1–10
                  </button>
                </div>
              </div>

              {/* Left vs Right Anchor Descriptions */}
              <div className="anchor-pair">
                <div className="anchor-left">
                  <span className="anchor-tag">1 · Left</span>
                  {issue.left_label}
                </div>
                <div className="anchor-right">
                  <span className="anchor-tag">{rating.scale_max} · Right</span>
                  {issue.right_label}
                </div>
              </div>

              {/* Tactile Numbered Rating Grid */}
              <div
                className={`score-grid scale-${rating.scale_max}`}
                role="radiogroup"
                aria-label={`Score for ${issue.title}`}
              >
                {scaleValues.map((val) => {
                  const isSelected = rating.raw_score === val;
                  const valTone = leaningTone(
                    normalizeScore(val, rating.scale_max)
                  );
                  return (
                    <button
                      key={val}
                      type="button"
                      id={`score-issue-${issue.id}-val-${val}`}
                      role="radio"
                      aria-checked={isSelected}
                      className={`score-btn ${
                        isSelected ? `selected-${valTone}` : ''
                      }`}
                      onClick={() =>
                        onChangeRating(issue.id, { ...rating, raw_score: val })
                      }
                    >
                      {val}
                    </button>
                  );
                })}
              </div>

              {/* Weight Slider */}
              <div className="weight-row">
                <div className="weight-meta">
                  <span className="weight-label">
                    <SlidersHorizontal
                      size={11}
                      style={{ marginRight: 4, verticalAlign: 'middle' }}
                    />
                    Issue Weight
                  </span>
                  <span className="weight-default-hint">
                    Default: {issue.default_weight}/10
                  </span>
                </div>

                <input
                  id={`weight-slider-issue-${issue.id}`}
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={rating.weight}
                  aria-label={`Weight for ${issue.title}`}
                  className="weight-slider"
                  onChange={(e) =>
                    onChangeRating(issue.id, {
                      ...rating,
                      weight: Number(e.target.value),
                    })
                  }
                />

                <span className="weight-badge">{rating.weight}×</span>
              </div>

              <div className="normalized-footnote">
                <span>
                  Normalized:{' '}
                  <strong className={`leaning-${tone}`}>
                    {norm.toFixed(1)} / 100
                  </strong>{' '}
                  ({rating.raw_score} on 1–{rating.scale_max})
                </span>
                {issue.source_attribution && (
                  <span>Source: {issue.source_attribution}</span>
                )}
              </div>
            </article>
          );
        })
      )}

      {/* Floating Save Bar */}
      <div className="save-bar">
        <div className="save-bar-status">
          {hasUnsavedChanges ? (
            <>
              <strong>Unsaved changes</strong>
              <div>Save to normalize &amp; update matches</div>
            </>
          ) : (
            <>
              <strong style={{ color: 'var(--success)' }}>
                <Check
                  size={13}
                  style={{ verticalAlign: 'middle', marginRight: 3 }}
                />
                Saved &amp; normalized
              </strong>
              <div>{activeIssues.length} active issues weighted</div>
            </>
          )}
        </div>

        <button
          type="button"
          id="save-assessment-btn"
          className="btn btn-primary btn-sm"
          disabled={saving || activeIssues.length === 0}
          onClick={onSave}
        >
          <Save size={15} />
          {saving ? 'Saving…' : 'Save & Score'}
        </button>
      </div>
    </>
  );
}
