// Run with one or more private v675 HTML builds. Extract only the code under test.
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
const secondCredited = club(90000007);
report(secondCredited, true, '2026-11-30');
db.clubs = [club(onTime.number, {visits:[1]}), late, otherLate, secondCredited].map(c => ({...c, visits:[1]}));
db.areas = [{code:'G1',baseClubs:4}];
let g1 = recognitionUnifiedRows().rows[1];
assert(recognitionNextTier(g1) === 'd', 'G1 targets baseline Distinguished');
assert(recognitionCurrentReadiness(g1) === 50, 'G1 screenshot case reports 50% toward the correct tier');
assert(recognitionCurrentMetrics(g1).startsWith('4/4 paid · 0/2 Distinguished'), 'displayed denominators match the target');
assert(!recognitionRosterLimit(g1, 'd'), 'blue remains reachable');
assert(!!recognitionRosterLimit(g1, 's') && !!recognitionRosterLimit(g1, 'p'), 'silver and gold are out of reach');
const rendered = recognitionBarHTML(g1);
assert((rendered.match(/recognition-tier-item out-of-reach/g)||[]).length === 2, 'only the two impossible trophies are grey');
assert(rendered.includes('width:50%') && rendered.includes('50%</strong> to Distinguished'), 'bar fill and label use the same target');
assert(rendered.includes('Out of reach'), 'grey trophies carry a text label');
const unreachable = {...g1, entity:'Blocked', data:{...g1.data, possibleDist:1, paid:6, round2Count:3}};
assert(closestDistinguishedArea([unreachable,g1]) === g1, 'ranking excludes unreachable areas despite high readiness');
assert(closestDistinguishedArea([unreachable]) === undefined, 'no closest area when the whole roster is blocked');
const g2 = {...g1, entity:'G2', data:{...g1.data,possibleDist:4}};
assert(closestDistinguishedArea([g1,g2]) === g2, 'on equal readiness and awards, rank the Area with more eligible clubs first');

const newClub = club(90000008, {charterDate:'2026-12-06',renewalOct2026:false,visits:[]});
db.clubs.push(newClub);
g1 = recognitionUnifiedRows().rows[1];
assert(!recognitionRosterLimit(g1, 's') && !recognitionRosterLimit(g1, 'p'), 'a recorded new charter reopens silver and gold');
assert(g1.data.dist === 0 && g1.data.paid === 4, 'a new charter does not award or pay itself');
assert(recognitionRosterLimit(recognitionUnifiedRows().rows[0], 'p').includes('paid clubs'), 'Division gold still needs enough potential paid clubs');
const withAward = c => ({...c, officialAward:'Distinguished', visits:[1,2]});
db.clubs = [withAward(onTime), withAward(secondCredited), late, otherLate];
g1 = recognitionUnifiedRows().rows[1];
assert(recognitionNextTier(g1) === 'd' && recognitionCurrentReadiness(g1) === 100, 'show highest earned tier when higher tiers are blocked');
checks;
`;

const setup = `
const db = { clubs: [], settings: { divisionBaseClubs: 4 }, database: { dcpBackend: { clubs: {} } } };
const n = Number;
const esc = String;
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

const presentationTest = String.raw`
db.clubs = [club(onTime.number),late,otherLate,secondCredited].map(c => ({...c,visits:[1]}));
const slides = [];
const pptx = {
  ShapeType: {roundRect:'roundRect',rect:'rect',ellipse:'ellipse'},
  addSlide() {
    const slide = {labels:[],shapes:[],addText(text) { this.labels.push(text); },
      addShape(type, options) { this.shapes.push({type,options}); }};
    slides.push(slide);
    return slide;
  }
};
const C = {blue:'76AFFF',green:'30A060'};
const snap = 'synthetic';
const addTitle = () => {};
const rounded = () => {};
const addPage = () => {};
let s;
`;

const inputs = process.argv.slice(2);
if (!inputs.length) throw new Error('Supply at least one v675 HTML build.');
for (const file of inputs) {
  const html = fs.readFileSync(file, 'utf8');
  if ((html.match(/function cspTaskDeadline\(/g) || []).length !== 1 || html.includes('CSP deadline was')) {
    throw new Error('Legacy CSP task deadline still present');
  }
  const code = setup +
    section(html, 'function clubRecognition(c)', 'function iconSVG(') +
    section(html, 'function recognitionTrophySVG(', 'function presentationDistinguishedCards()') +
    scenarios + presentationTest +
    section(html, '  // 4 — Recognition Progress', '  // 4 — Potential new clubs') +
    `assert(slides[0].labels.includes('50% · Distinguished'), 'PowerPoint shows G1 target progress');
     assert(slides[0].shapes.filter(shape => shape.type==='ellipse').slice(-3)
       .map(shape => shape.options.fill.color).join() === '76AFFF,A0ABB8,A0ABB8', 'PowerPoint greys out the same trophies');
     checks;`;
  const result = vm.runInNewContext(code);
  console.log(`${require('node:path').basename(file)}: ${result} checks passed`);
}
