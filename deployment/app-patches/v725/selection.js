// The club filter can browse saved meetings without changing the operator's current meeting.
const activeMeetingKeyV725 = 'hdg_active_meeting_v478';
const generatedMeetingsV725 = new Set();
let activeMeetingIdV725;
let meetingClubFilterTouchedV725 = false;

function savedMeetingV725() {
  try { return JSON.parse(localStorage.getItem(activeMeetingKeyV725) || 'null'); }
  catch (_) { return null; }
}
function meetingClubAllowedV725(number) {
  return !number || communityScopedClubsForRole().some(c => normalized(c.number) === normalized(number));
}
function communityAgendaCurrentRecord() {
  if (activeMeetingIdV725 === undefined) activeMeetingIdV725 = savedMeetingV725()?.id ?? null;
  const legacy = db.ui?.sharedMeetingContext;
  const id = activeMeetingIdV725 ?? (legacy?.source === 'agenda' ? legacy.agendaRecordId : '');
  if (!id) return null;
  const record = agendaStore().find(r => r.id === id);
  return record && meetingClubAllowedV725(record.clubNumber) ? record : null;
}
function rememberMeetingV725(record) {
  try {
    localStorage.setItem(activeMeetingKeyV725, JSON.stringify({
      club: record?.clubNumber || $('agendaImportClub')?.value || '',
      id: record?.id || ''
    }));
  } catch (_) {}
}
function selectCommunityAgendaMeeting(id) {
  const record = id ? agendaStore().find(r => r.id === id) : null;
  if (id && (!record || !meetingClubAllowedV725(record.clubNumber))) return false;
  if (id !== communityAgendaCurrentRecord()?.id &&
      window.hdgV725?.confirmTimer(() => selectCommunityAgendaMeeting(id))) return false;

  const previousId = activeMeetingIdV725;
  const previousClub = communityAgendaCurrentRecord()?.clubNumber;
  agendaClubOptions();
  const clubSelect = $('agendaImportClub');
  if (record && clubSelect) {
    const option = [...clubSelect.options].find(o => normalized(o.value) === normalized(record.clubNumber));
    if (!option) return false;
    clubSelect.value = option.value;
    if (normalized(previousClub) !== normalized(record.clubNumber)) agendaVisualStyleChoice = 'auto';
    const club = (db.clubs || []).find(c => normalized(c.number) === normalized(record.clubNumber));
    if (club) agendaRefreshRecordClubData(record, club);
  }

  // Populate the options first. The exact ID survives even while the club filter is browsing elsewhere.
  agendaRefreshMemberDatalist(clubSelect?.value || '');
  populateAgendaMeetingOptionsV725(record?.id || '');
  activeMeetingIdV725 = record?.id || '';
  rememberMeetingV725(record);
  if (previousId !== activeMeetingIdV725) {
    meetingBallotTogglePrivateResults(false);
    meetingTimerResetState(record);
  }
  renderCommunityAgendaRecord();
  window.refreshAgendaTemplateLibraryV371?.();
  return true;
}

function populateAgendaMeetingOptionsV725(id) {
  const select = $('agendaMeetingSelect');
  if (!select) return;
  const clubNumber = $('agendaImportClub')?.value || '';
  const records = agendaStore()
    .filter(r => normalized(r.clubNumber) === normalized(clubNumber))
    .sort((a, b) => String(b.meetingDate || '').localeCompare(String(a.meetingDate || '')));
  select.innerHTML = '<option value="">Choose a saved meeting</option>' + records.map(r =>
    `<option value="${esc(r.id)}">${esc(agendaPrettyDate(r.meetingDate))} · ${esc(r.clubName || 'Meeting')}</option>`
  ).join('');
  select.value = records.some(r => r.id === id) ? id : '';
}
function renderCommunityAgendaPrototype(keepClubFilter = false) {
  agendaClubOptions();
  const club = $('agendaImportClub');
  const record = communityAgendaCurrentRecord();
  if (club && !club.value && !keepClubFilter && !meetingClubFilterTouchedV725) {
    const number = record?.clubNumber || savedMeetingV725()?.club || '';
    const option = [...club.options].find(o => normalized(o.value) === normalized(number));
    if (option) club.value = option.value;
  }
  agendaRefreshMemberDatalist(record?.clubNumber || club?.value || '');
  populateAgendaMeetingOptionsV725(record?.id || '');
  renderCommunityAgendaRecord();
  renderMeetingToolsMeetingSelector();
}
