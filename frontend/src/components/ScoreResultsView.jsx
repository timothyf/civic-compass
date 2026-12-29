import React from 'react';
import { ArrowRight, History, Scale } from 'lucide-react';
import SpectrumMeter from './SpectrumMeter';
import { leaningTone } from '../utils/scoring';

export default function ScoreResultsView({
  assessment,
  history,
  onNavigateTab,
}) {
  if (!assessment || !assessment.ratings || assessment.ratings.length === 0) {
    return (
      <div className="card empty-state">
        <Scale size={28} style={{ marginBottom: 8, opacity: 0.55 }} />
        <p style={{ margin: '0 0 12px' }}>
          Rate the political issues and tap <strong>Save &amp; Score</strong> to
          compute your normalized weighted leaning.
        </p>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => onNavigateTab('rate')}
        >
          Start Rating Issues
        </button>
      </div>
    );
  }

  const tone = leaningTone(assessment.total_normalized_score);
  const signedSpectrum = Number(assessment.spectrum_score || 0);
  const sortedRatings = [...assessment.ratings].sort(
    (a, b) => b.weight - a.weight || a.issue_title.localeCompare(b.issue_title)
  );

  return (
    <>
      <div className="section-intro">
        <h2>Normalized Evaluation</h2>
        <p>
          All issue ratings—whether scored 1–5 or 1–10—are normalized onto a
          common 0–100 scale and combined using your assigned weights.
        </p>
      </div>

      {/* Hero Score Card */}
      <section className="score-hero" id="score-hero-card">
        <div className="score-hero-top">
          <div>
            <div className="score-kicker">Weighted Political Leaning</div>
            <div
              className={`leaning-label leaning-${tone}`}
              style={{ fontSize: '1.35rem' }}
            >
              {assessment.leaning_label}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="score-kicker">Common Scale</div>
            <div className={`score-big-number leaning-${tone}`}>
              {Number(assessment.total_normalized_score).toFixed(1)}
            </div>
          </div>
        </div>

        <SpectrumMeter normalizedScore={assessment.total_normalized_score} />

        <div className="metrics-strip">
          <div className="metric-cell">
            <span className="metric-cell-label">Spectrum (-100..+100)</span>
            <span className="metric-cell-value">
              {signedSpectrum > 0 ? `+${signedSpectrum.toFixed(1)}` : signedSpectrum.toFixed(1)}
            </span>
          </div>
          <div className="metric-cell">
            <span className="metric-cell-label">Total Weight</span>
            <span className="metric-cell-value">{assessment.total_weight}</span>
          </div>
          <div className="metric-cell">
            <span className="metric-cell-label">Issues Rated</span>
            <span className="metric-cell-value">{assessment.rated_count}</span>
          </div>
        </div>

        <button
          type="button"
          id="view-candidate-matches-btn"
          className="btn btn-primary"
          onClick={() => onNavigateTab('match')}
        >
          Compare Platform Alignment
          <ArrowRight size={16} />
        </button>
      </section>

      {/* Weighted Breakdown */}
      <section className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            marginBottom: 14,
          }}
        >
          <h3 style={{ margin: 0, fontSize: '0.98rem' }}>
            Issue-by-Issue Breakdown
          </h3>
          <span className="mono-stat">Sorted by weight</span>
        </div>

        <div className="breakdown-list">
          {sortedRatings.map((item) => {
            const norm = Number(item.normalized_score);
            const itemTone = leaningTone(norm);
            const barLeft = norm >= 50 ? 50 : norm;
            const barWidth = Math.max(Math.abs(norm - 50), 2);
            const barColor =
              itemTone === 'left'
                ? 'var(--left-primary)'
                : itemTone === 'right'
                ? 'var(--right-primary)'
                : 'var(--center-primary)';

            return (
              <div key={item.issue_id} className="breakdown-item">
                <div className="breakdown-header">
                  <span className="breakdown-title">{item.issue_title}</span>
                  <span className={`mono-stat leaning-${itemTone}`}>
                    {norm.toFixed(1)}/100
                  </span>
                </div>

                <div className="mini-bar-track">
                  <div className="mini-bar-center" />
                  <div
                    className="mini-bar-fill"
                    style={{
                      left: `${barLeft}%`,
                      width: `${barWidth}%`,
                      background: barColor,
                    }}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.72rem',
                    color: 'var(--ink-muted)',
                  }}
                >
                  <span>
                    Raw: {item.raw_score} / {item.scale_max}
                  </span>
                  <span>
                    Weight: {item.weight}× ({Number(item.weight_share_pct).toFixed(1)}% share)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Saved History */}
      {history && history.length > 0 && (
        <section className="card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              marginBottom: 10,
            }}
          >
            <History size={15} />
            <h3 style={{ margin: 0, fontSize: '0.95rem' }}>
              Saved Snapshots ({history.length})
            </h3>
          </div>
          {history.slice(0, 5).map((snap) => (
            <div key={snap.id} className="group-member-row">
              <div>
                <div style={{ fontWeight: 600 }}>{snap.leaning_label}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                  {new Date(snap.completed_at || snap.created_at).toLocaleString()}
                </div>
              </div>
              <span className="mono-stat">
                {Number(snap.total_normalized_score).toFixed(1)} / 100
              </span>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
