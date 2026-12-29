import React from 'react';

export default function SpectrumMeter({ normalizedScore = 50, showAxis = true }) {
  const clamped = Math.min(Math.max(Number(normalizedScore) || 0, 0), 100);

  return (
    <div className="spectrum-track-wrap" aria-label={`Political spectrum position ${clamped} out of 100`}>
      <div className="spectrum-track">
        <div className="spectrum-center-tick" />
        <div
          className="spectrum-marker"
          style={{ left: `${clamped}%` }}
          title={`Normalized score: ${clamped} / 100`}
        />
      </div>
      {showAxis && (
        <div className="spectrum-axis-labels">
          <span>Left (0)</span>
          <span>Center (50)</span>
          <span>Right (100)</span>
        </div>
      )}
    </div>
  );
}
