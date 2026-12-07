function recognitionTarget(row, key) {
  return row.isDivision
    ? divisionRecognitionTierProgress(row.data, key)
    : areaRecognitionTierProgress(row.data, key);
}

function recognitionRosterLimit(row, key) {
  const target = recognitionTarget(row, key);
  const {possibleDist, rosterCount} = row.data;
  if (possibleDist < target.distTarget) {
    return `Current roster: at most ${possibleDist}/${target.distTarget} Distinguished clubs after CSP deadlines.`;
  }
  if (rosterCount < target.paidTarget) {
    return `Current roster: at most ${rosterCount}/${target.paidTarget} paid clubs.`;
  }
  if (!row.isDivision && rosterCount < target.visitTarget) {
    return `Current roster: at most ${rosterCount}/${target.visitTarget} club visits per round.`;
  }
  return '';
}

function recognitionNextTier(row) {
  let achieved = 'd';
  for (const key of ['d', 's', 'p']) {
    if (recognitionTierMet(row.data, key, row.isDivision)) achieved = key;
    else if (!recognitionRosterLimit(row, key)) return key;
    else break;
  }
  return achieved;
}

function recognitionCurrentReadiness(row, key = recognitionNextTier(row)) {
  if (recognitionTierMet(row.data, key, row.isDivision)) return 100;
  return Math.min(99, recognitionTarget(row, key).progress);
}

function recognitionCurrentMetrics(row, key = recognitionNextTier(row)) {
  const target = recognitionTarget(row, key);
  const {paid, dist, round1Count, round2Count} = row.data;
  const metrics = `${paid}/${target.paidTarget} paid · ${dist}/${target.distTarget} Distinguished`;
  if (row.isDivision) return metrics;
  return `${metrics} · R1 ${round1Count}/${target.visitTarget} · R2 ${round2Count}/${target.visitTarget}`;
}

function closestDistinguishedArea(rows) {
  return rows.filter(row => !row.isDivision && !recognitionRosterLimit(row, 'd')).sort((a, b) =>
    recognitionCurrentReadiness(b, 'd') - recognitionCurrentReadiness(a, 'd') ||
    b.data.dist - a.data.dist ||
    b.data.possibleDist - b.data.dNeed - (a.data.possibleDist - a.data.dNeed)
  )[0];
}
