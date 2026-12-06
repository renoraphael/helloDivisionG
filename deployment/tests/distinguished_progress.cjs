// Run with one or more private v673 HTML builds. Extract only the code under test.
const fs = require('node:fs');
const vm = require('node:vm');

const scenarios = String.raw`
let checks = 0;
function assert(condition, label) {
  if (!condition) throw new Error(label);
  checks++;
}
function club(number, fields = {}) {
  return {number, area: 'G1', members: 25, baseMembers: 20, dcpGoals: 10,
    renewalOct2026: true, visits: [1, 2], ...fields};
}
function report(c, credit, reportingDate, programYear = '2026-2027') {
  const key = programYear + ':' + String(c.number).padStart(8, '0');
  const clubs = db.database.dcpBackend.clubs;
  (clubs[key] ||= {snapshots: []}).snapshots.push({reportingDate, csp: {requirementMet: credit}});
}
const onTime = club(90000001, {officialAward: 'Distinguished'});
const late = club(90000002, {cspSubmitted: true, officialAward: 'Smedley Distinguished'});
const pending = club(90000003, {charterDate: '2026-11-15'});
const unknown = club(90000004, {cspSubmitted: true});
report(onTime, true, '2026-11-30');
report(onTime, null, '2026-12-01');
report(late, false, '2026-11-30');
report(pending, false, '2026-11-30');
report(unknown, true, '2026-06-30', '2025-2026');
assert(cspCalendarDate(new Date('2026-10-01T06:59:00Z')) === '2026-09-30', 'Pacific deadline date');
assert(cspCalendarDate(new Date('2026-10-01T07:00:00Z')) === '2026-10-01', 'Pacific deadline rollover');
assert(clubRecognition(onTime).level === 'Smedley Distinguished', 'confirmed credit unlocks all tiers');
assert(clubRecognition(late).level === 'Not qualified', 'late CSP blocks every award tier despite 10 goals');
assert(clubRecognitionStatusText(late, clubRecognition(late)).includes('Ineligible this year'), 'club explains deadline blocker');
assert(clubOfficialRecognition(late) === '', 'conflicting award field does not count after missed deadline');
assert(clubCspRecognitionStatus(unknown).state === 'unverified', 'checkbox and prior program year cannot establish credit');
assert(clubCspRecognitionStatus(pending).state === 'pending', 'negative before charter deadline is pending');
assert(clubCspRecognitionStatus(pending).deadline === '2027-02-13', 'charter deadline uses 90 days across calendar years');
assert(clubCspRecognitionStatus(pending, '2027-02-14').state === 'unverified', 'stale pre-deadline report cannot disqualify');
assert(clubCspRecognitionStatus(late, '2026-09-30').state === 'pending', 'deadline day remains open');
report(late, true, '2026-12-02');
assert(clubRecognition(late).distinguished, 'newer official credit can correct the source report');
report(late, false, '2026-12-03');

const otherLate = club(90000005);
const thirdLate = club(90000006);
report(otherLate, false, '2026-11-30');
report(thirdLate, false, '2026-11-30');
db.clubs = [onTime, late, otherLate, thirdLate];
const area = areaRecognition({code: 'G1', baseClubs: 4});
const division = divisionRecognition();
assert(area.dist === 1 && division.dist === 1, 'Area and Division count one official award');
assert(area.paid === 4 && division.paid === 4, 'CSP does not remove paid clubs');
assert(area.base === 4 && division.base === 4, 'CSP does not reduce the club base');
assert(area.round1Count === 4 && area.round2Count === 4, 'completed visits still count');
assert(areaRecognitionTierProgress(area, 'd').progress === 88, 'Area readiness uses corrected award count');
assert(divisionRecognitionTierProgress(division, 'd').progress === 75, 'Division readiness uses corrected award count');
assert(recognitionForecastText({data: area, isDivision: false}, 'd').includes('at most 1/2'), 'Area shows unreachable target');
assert(recognitionForecastText({data: division, isDivision: true}, 'd').includes('at most 1/2'), 'Division shows unreachable target');
db.clubs = [onTime, late, otherLate, unknown];
assert(areaRecognition({code: 'G1', baseClubs: 4}).priority !== area.priority, 'unverified credit does not make target unreachable');
assert(recognitionForecastText({data: divisionRecognition(), isDivision: true}, 'd').includes('unverified CSP'), 'forecast exposes dependence on unverified data');

const yes = Object.keys(district87CspBaseline.credit).find(k => district87CspBaseline.credit[k]);
const no = Object.keys(district87CspBaseline.credit).find(k => !district87CspBaseline.credit[k]);
assert(clubCspRecognitionStatus(club(yes)).state === 'credited', 'published baseline supplies affirmative credit');
assert(clubCspRecognitionStatus(club(no)).state === 'missed', 'published baseline supplies post-deadline negative credit');
const corrected = club(no);
report(corrected, true, '2026-12-02');
assert(clubCspRecognitionStatus(corrected).state === 'credited', 'newer imported report supersedes baseline');
assert(clubCspRecognitionStatus(club(yes), '2027-07-01').state === 'pending', 'baseline does not carry into next program year');
checks;
`;

const setup = `
const db = { clubs: [], settings: { divisionBaseClubs: 4 }, database: { dcpBackend: { clubs: {} } } };
const n = Number;
const pct = (current, target) => Math.round(current / target * 100);
const currentClubMemberCount = c => c.members;
const publicClubProfile = c => c.publicProfile || {};
const currentPaidClub = c => c.renewalOct2026 === true;
const aprilRenewalReadiness = () => ({ready: true});
const clubVisitCompleted = (c, round) => c.visits.includes(round);
const NativeDate = globalThis.Date;
class Date extends NativeDate {
  constructor(...args) { super(...(args.length ? args : ['2026-12-06T09:00:00Z'])); }
}
`;

function section(html, start, stop) {
  const first = html.indexOf(start);
  const last = html.indexOf(stop, first + start.length);
  if (first < 0 || last < 0) throw new Error('Expected app source was missing: ' + start);
  return html.slice(first, last);
}

const inputs = process.argv.slice(2);
if (!inputs.length) throw new Error('Supply at least one v673 HTML build.');
for (const file of inputs) {
  const html = fs.readFileSync(file, 'utf8');
  if ((html.match(/function cspTaskDeadline\(/g) || []).length !== 1 || html.includes('CSP deadline was')) {
    throw new Error('Legacy CSP task deadline still present');
  }
  const code = setup +
    section(html, 'function clubRecognition(c)', 'function iconSVG(') +
    section(html, 'function recognitionGapText(', 'function recognitionCurrentReadiness(') +
    scenarios;
  const result = vm.runInNewContext(code);
  console.log(`${require('node:path').basename(file)}: ${result} checks passed`);
}
