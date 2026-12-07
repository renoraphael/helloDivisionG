function cspCalendarDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(date);
  const calendar = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${calendar.year}-${calendar.month}-${calendar.day}`;
}

function cspTaskDeadline(c, yearStart) {
  const charter = c?.charteredOn || c?.charterDate || publicClubProfile(c).charterDate;
  if (/^\d{4}-\d{2}-\d{2}$/.test(charter || '') && charter >= `${yearStart}-07-01`
    && charter <= `${yearStart + 1}-06-30`) {
    const deadline = new Date(charter + 'T00:00:00Z');
    deadline.setUTCDate(deadline.getUTCDate() + 90);
    return deadline.toISOString().slice(0, 10);
  }
  return `${yearStart}-09-30`;
}

function clubCspRecognitionStatus(c, today = cspCalendarDate()) {
  const yearStart = Number(today.slice(0, 4)) - (today.slice(5, 7) < '07' ? 1 : 0);
  const year = `${yearStart}-${yearStart + 1}`;
  const clubNumber = String(c?.number ?? '').padStart(8, '0');
  const deadline = cspTaskDeadline(c, yearStart);
  const baseline = district87CspBaseline;
  const baselineCredit = baseline.programYear === year ? baseline.credit[clubNumber] : undefined;
  const snapshots = db.database?.dcpBackend?.clubs?.[`${year}:${clubNumber}`]?.snapshots || [];
  // The DCP importer stores snapshots by reporting date. Skip snapshots with no CSP determination.
  const report = snapshots.findLast(s => typeof s.csp?.requirementMet === 'boolean');
  const useReport = !!report && (baselineCredit === undefined || report.reportingDate >= baseline.reportingDate);
  const credit = useReport ? report.csp.requirementMet : baselineCredit;
  const asOf = useReport ? report.reportingDate : baselineCredit === undefined ? '' : baseline.reportingDate;

  if (credit === true) return { state: 'credited', deadline, label: 'Credit confirmed' };
  if (credit === false && asOf > deadline && today > deadline) {
    return { state: 'missed', deadline, label: 'Deadline missed' };
  }
  if (today <= deadline) return { state: 'pending', deadline, label: 'Credit pending' };
  return { state: 'unverified', deadline, label: 'Credit unverified' };
}

function clubRecognitionTotals(clubs) {
  const totals = { dist: 0, cspMissed: 0, cspUnverified: 0 };
  for (const club of clubs) {
    const status = clubCspRecognitionStatus(club);
    if (status.state === 'missed') totals.cspMissed++;
    if (status.state === 'unverified') totals.cspUnverified++;
    if (clubOfficialRecognition(club, status)) totals.dist++;
  }
  return { ...totals, rosterCount: clubs.length, possibleDist: clubs.length - totals.cspMissed };
}

function recognitionCspForecast(data, target) {
  if (data.possibleDist < target) {
    return `Current roster: at most ${data.possibleDist}/${target} Distinguished clubs after CSP deadlines.`;
  }
  if (data.dist < target && data.possibleDist - data.cspUnverified < target) {
    return 'Reaching this target depends on clubs with unverified CSP credit.';
  }
  return '';
}
