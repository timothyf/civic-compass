export function normalizeScore(rawScore, scaleMax) {
  const max = scaleMax === 10 ? 10 : 5;
  const clamped = Math.min(Math.max(Number(rawScore) || 1, 1), max);
  return Number((((clamped - 1) / (max - 1)) * 100).toFixed(1));
}

export function toSpectrumScore(normalizedScore) {
  return Number(((normalizedScore - 50) * 2).toFixed(1));
}

export function convertScoreBetweenScales(rawScore, fromScale, toScale) {
  if (fromScale === toScale) return rawScore;
  const norm = normalizeScore(rawScore, fromScale);
  const converted = Math.round((norm / 100) * (toScale - 1) + 1);
  return Math.min(Math.max(converted, 1), toScale);
}

export function leaningLabelFor(normalizedScore) {
  if (normalizedScore <= 22) return 'Strongly Left';
  if (normalizedScore <= 38) return 'Left-Leaning';
  if (normalizedScore <= 46) return 'Center-Left';
  if (normalizedScore < 54) return 'Balanced / Center';
  if (normalizedScore < 62) return 'Center-Right';
  if (normalizedScore < 78) return 'Right-Leaning';
  return 'Strongly Right';
}

export function leaningTone(normalizedScore) {
  if (normalizedScore < 46) return 'left';
  if (normalizedScore > 54) return 'right';
  return 'center';
}

export function computeLiveSummary(draftRatings) {
  const entries = Object.values(draftRatings);
  if (entries.length === 0) {
    return {
      totalNormalized: 50,
      spectrumScore: 0,
      totalWeight: 0,
      label: 'Balanced / Center',
      tone: 'center',
    };
  }

  let weightedSum = 0;
  let totalWeight = 0;

  for (const item of entries) {
    const norm = normalizeScore(item.raw_score, item.scale_max);
    const weight = Math.max(0, Number(item.weight) || 0);
    weightedSum += norm * weight;
    totalWeight += weight;
  }

  const totalNormalized =
    totalWeight > 0 ? Number((weightedSum / totalWeight).toFixed(1)) : 50.0;

  return {
    totalNormalized,
    spectrumScore: toSpectrumScore(totalNormalized),
    totalWeight,
    label: leaningLabelFor(totalNormalized),
    tone: leaningTone(totalNormalized),
  };
}
