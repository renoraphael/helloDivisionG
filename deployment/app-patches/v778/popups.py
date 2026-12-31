"""v778: every alert(), confirm() and prompt() outside the protected parts, call by call.

Left as the browser's own on purpose: the code in deployment/known-good/ (WhatsApp parser, agenda builder,
meeting timer, ballot, poster generator), the in-app ballot and Presentations.

A caller that cannot wait (an ordinary function) uses hdgSure / hdgText: it stops where it stopped on "Cancel",
and on yes the same action runs again from the top. `again` must therefore repeat everything the caller does
after the question, which is why a few callers are rewritten too."""


class Patch:
    def __init__(self, html):
        self.html = html
        self.missing = []

    def swap(self, old, new, count=1, only=None):
        """Replace `old`, which must occur exactly `count` times. `only`: a script id of the website build;
        where the file has no such script (the offline build) there is nothing to do."""
        if only and f'<script id="{only}"' not in self.html:
            return
        found = self.html.count(old)
        if found != count:
            self.missing.append(f'{found} of {count}: {old[:110]!r}')
            return
        self.html = self.html.replace(old, new)

    def tell(self, text, count=1, how='hdgAlert', only=None):
        """Turn alert(<text>... into hdgAlert / hdgNotice. `text` starts at the quote."""
        self.swap('alert(' + text, how + '(' + text, count, only)


DANGER = 'danger:true'


def confirms(p):
    s = p.swap
    # ---- website only: signing out, officer access, club Exco, member import, speeches (all already async)
    w = 'hdg-cloud-adapter'
    s("if(!confirm('Projects edits could not be checked. Discard local Projects edits and sign out?'))return;",
      "if(!await hdgAsk('Discard local Projects edits and sign out?',{line:'Projects edits could not be checked.',ok:'Discard and sign out',danger:true}))return;", only=w)
    s("if(!confirm((active?'Grant access to Division G member records for ':'Revoke Division G server access for ')+email+'?'))return;",
      "if(!await hdgAsk((active?'Grant access to Division G member records for ':'Revoke Division G server access for ')+email+'?',{ok:active?'Grant access':'Revoke access',danger:!active}))return;", only=w)
    s("if(seat.mine&&!confirm('Give your own seat away? You may lose this club\\'s officer access at once.'))return;",
      "if(seat.mine&&!await hdgAsk('Give your own seat away?',{line:'You may lose this club\\'s officer access at once.',ok:'Give seat away',danger:true}))return;", only='hdg-club-exco')
    s("if(!confirm('Undo the member database changes from this import? The app\\'s own member list is not changed.')){b.disabled=false;return;}",
      "if(!await hdgAsk('Undo the member database changes from this import?',{line:'The app\\'s own member list is not changed.',ok:'Undo changes',danger:true})){b.disabled=false;return;}", only='hdg-member-import')
    s("if(!confirm('Remove this speech from your record?'))return;",
      "if(!await hdgAsk('Remove this speech from your record?',{ok:'Remove speech',danger:true}))return;", only='hdg-speech-records')

    # ---- sample data and backups
    s("if(forceAsk && !confirm('Replace current data with the prefilled sample dataset?')) return;",
      "if(forceAsk && !hdgSure('Replace current data with the prefilled sample dataset?',()=>loadSampleData(true),{ok:'Replace data',danger:true})) return;")
    s("if(!confirm(portableRestorePreflightText(parsed,file.name||'backup.json')))return false;",
      "if(!await hdgAsk(portableRestorePreflightText(parsed,file.name||'backup.json'),{ok:'Restore',danger:true}))return false;")
    s("if(!confirm(portableRestorePreflightText(parsed,file.name||'backup.json')))return;",
      "if(!await hdgAsk(portableRestorePreflightText(parsed,file.name||'backup.json'),{ok:'Restore',danger:true}))return;")
    # the data pack is applied inside a transaction that cannot wait: ask before it, pass the answer in
    s("const result=runDataTransaction('Division Data Pack import',()=>applyOnboardingDataPackUnsafe(),{allowDestructive});",
      "const asked=onboardingDataPackStage;const sure=allowDestructive?await hdgAsk(portableRestorePreflightText({format:'hello-division-dashboard',data:asked.data},asked.fileName||'backup.json'),{ok:'Restore',danger:true}):false;\n"
      "    const result=runDataTransaction('Division Data Pack import',()=>applyOnboardingDataPackUnsafe(sure),{allowDestructive});")
    s("function applyOnboardingDataPackUnsafe(){", "function applyOnboardingDataPackUnsafe(sure){")
    s("if(st.full){if(!confirm(portableRestorePreflightText({format:'hello-division-dashboard',data:st.data},st.fileName||'backup.json')))return;db=",
      "if(st.full){if(!sure)return;db=")

    # ---- records
    def delete(sig, newsig, question, call, ok, spaced=True):
        s(sig, newsig)
        gap = ' ' if spaced else ''
        s(f"if (!confirm({question})) return;" if spaced else f"if(!confirm({question}))return;",
          f"if{gap}(!hdgSure({question},again||(()=>{call}),{{ok:'{ok}',{DANGER}}})){gap}return;")

    delete('function deleteClub(id) {', 'function deleteClub(id,again) {', "'Delete this club?'", 'deleteClub(id)', 'Delete club')
    delete('function deleteReport(id) {', 'function deleteReport(id,again) {', "'Delete this report?'", 'deleteReport(id)', 'Delete report')
    delete('function deleteProspect(id) {', 'function deleteProspect(id,again) {', "'Delete this prospect?'", 'deleteProspect(id)', 'Delete prospect')
    delete('function deleteContest(id) {', 'function deleteContest(id,again) {', "'Delete this contest schedule item?'", 'deleteContest(id)', 'Delete contest')
    delete('function deleteTli(id){', 'function deleteTli(id,again){', "'Delete this supplementary TLI?'", 'deleteTli(id)', 'Delete TLI', spaced=False)
    s('function deleteMemberRecord(key){', 'function deleteMemberRecord(key,again){')
    s("if(!confirm('Delete this member record permanently?')) return;",
      "if(!hdgSure('Delete this member record permanently?',again||(()=>deleteMemberRecord(key)),{ok:'Delete member',danger:true})) return;")
    s('function deleteOfficerRecord(id){', 'function deleteOfficerRecord(id,again){')
    s("if(!confirm(`Delete Exco record for ${o.name||'this officer'}?`))return;",
      "if(!hdgSure(`Delete Exco record for ${o.name||'this officer'}?`,again||(()=>deleteOfficerRecord(id)),{ok:'Delete officer',danger:true}))return;")
    # the list actions redraw after the delete
    for case, fn in (('del-club', 'deleteClub'), ('del-prospect', 'deleteProspect'),
                     ('del-member', 'deleteMemberRecord'), ('del-officer', 'deleteOfficerRecord')):
        s(f"case '{case}':{fn}(id);draw();break;",
          f"case '{case}':{{const go=()=>{{{fn}(id,go);draw();}};go();break;}}")
    # special meetings; the calendar card has already asked, so it says so instead of replacing confirm()
    s('function deleteSpecialMeeting(id){', 'function deleteSpecialMeeting(id,asked){')
    s("if(!confirm(`Delete special meeting \"${s.title}\" for ${s.clubName||c?.name||'this club'}?`))return;",
      "if(!asked&&!hdgSure(`Delete special meeting \"${s.title}\" for ${s.clubName||c?.name||'this club'}?`,()=>deleteSpecialMeeting(id),{ok:'Delete meeting',danger:true}))return;")
    s("ask=window.confirm;window.confirm=()=>true;try{deleteSpecialMeeting(s.id);}finally{window.confirm=ask;}",
      "asked=true;deleteSpecialMeeting(s.id,asked);")

    # ---- leadership team (the first definition of each is replaced by a later one)
    s('function appointLeadershipTeamMember(event){', 'function appointLeadershipTeamMember(event,again){')
    s('window.appointLeadershipTeamMember=function(event){', 'window.appointLeadershipTeamMember=function(event,again){', 2)
    s("role=String(prompt('Role title for this appointment:','Assistant')||'').trim();",
      "role=String(hdgText('Role title for this appointment:','Assistant',again||(()=>window.appointLeadershipTeamMember(event)),{ok:'Appoint'})||'').trim();", 2)
    s("""form.addEventListener('submit',e=>{
  const count=()=>ensureLeadershipTeams().length,before=count();
  appointLeadershipTeamMember(e);""", """form.addEventListener('submit',function go(e){
  const count=()=>ensureLeadershipTeams().length,before=count();
  appointLeadershipTeamMember(e,()=>go(e));""")
    s('function removeLeadershipTeamMember(id){', 'function removeLeadershipTeamMember(id,again){')
    s('window.removeLeadershipTeamMember=function(id){', 'window.removeLeadershipTeamMember=function(id,again){')
    s("if(!confirm(`Remove ${row.name} from your leadership team?`))return;",
      "if(!hdgSure(`Remove ${row.name} from your leadership team?`,again||(()=>window.removeLeadershipTeamMember(id)),{ok:'Remove',danger:true}))return;", 2)
    s("else if(act==='unappoint'){removeLeadershipTeamMember(v);drawCouncil();}",
      "else if(act==='unappoint'){const go=()=>{removeLeadershipTeamMember(v,go);drawCouncil();};go();}")
    s("const next=String(prompt(`Area ${areaCode} Director name:`,current)||'').trim();",
      "const next=String(hdgText(`Area ${areaCode} Director name:`,current,()=>window.updateAreaDirectorRecord(areaCode),{ok:'Save'})||'').trim();")

    # ---- TI dashboard CSV: the reader callback can wait
    s("""    r.onload=()=>{
      const clubs=parseOnboardingCsv(r.result);""", """    r.onload=async()=>{
      const clubs=parseOnboardingCsv(r.result);""")
    s("const date=prompt('Official source/reporting date (YYYY-MM-DD):',localDateISO());",
      "const date=await hdgAskText('Official source/reporting date (YYYY-MM-DD):',localDateISO(),{ok:'Use this date'});")

    # ---- poster studio photos and club logo
    for name, ok in (("Delete this saved photo of ${f.e.name}?", 'Delete photo'),
                     ("Delete all saved photos of ${en.name}?", 'Delete photos')):
        head = "if(!en||!confirm(`" if 'all saved' in name else "if(!confirm(`"
        new = head.replace('!confirm(', '!hdgSure(')
        s(f"{head}{name} It can't be undone.`))return;",
          f"{new}{name}`,()=>onClick(ev),{{line:\"It can't be undone.\",ok:'{ok}',danger:true}}))return;")
    s("box.addEventListener('click',ev=>{const b=ev.target.closest('[data-rm]');",
      "box.addEventListener('click',function rm(ev){const b=ev.target.closest('[data-rm]');")
    s("if(!confirm(`Remove the saved logo of ${c.name}?`))return;",
      "if(!hdgSure(`Remove the saved logo of ${c.name}?`,()=>rm(ev),{ok:'Remove logo',danger:true}))return;")

    # ---- TLI and contest editors
    s("function canSwitch(d){if(window.hdSheet?.form()===d)return hdSheet.close();return !(d.__isOpen&&d.__dirty?.()&&!confirm('Discard your unsaved changes?'));}",
      "function canSwitch(d,again){if(window.hdSheet?.form()===d)return hdSheet.close(false,again);return !(d.__isOpen&&d.__dirty?.()&&!hdgSure('Discard your unsaved changes?',again,{ok:'Discard',danger:true}));}")
    for fn in ('openTli', 'openContest'):
        head = p.html.find(f'function {fn}(id,tab){{')
        at = p.html.find('if(!canSwitch(d))return;', head)
        if head < 0 or at < 0 or at - head > 2500:
            p.missing.append(f'canSwitch call in {fn}')
            continue
        p.html = p.html[:at] + f'if(!canSwitch(d,()=>{fn}(id,tab)))return;' + p.html[at + len('if(!canSwitch(d))return;'):]
    s("function tryClose(d){if(d.__dirty?.()&&!confirm('Discard your unsaved changes?'))return;",
      "function tryClose(d){if(d.__dirty?.()&&!hdgSure('Discard your unsaved changes?',()=>tryClose(d),{ok:'Discard',danger:true}))return;")
    s("v==='Cancelled'&&!confirm('Cancel this session?'))return;",
      "v==='Cancelled'&&!hdgSure('Cancel this session?',()=>click761(e),{ok:'Mark cancelled',danger:true}))return;")
    s("if(v==='delete'){deleteTli(t.id);if(!db.tlis.includes(t))phone.close();return}",
      "if(v==='delete'){const go=()=>{deleteTli(t.id,go);if(!db.tlis.includes(t))phone.close();};go();return}")
    s("d.__onDelete=()=>{if(!t)return;deleteTli(t.id);", "d.__onDelete=function go(){if(!t)return;deleteTli(t.id,go);")
    s("d.__onDelete=()=>{if(!c)return;deleteContest(c.id);", "d.__onDelete=function go(){if(!c)return;deleteContest(c.id,go);")
    s("clear:()=>{if(held(draft)&&confirm('Clear all three places and their availability? Save to apply.')){",
      "clear:function go(){if(held(draft)&&hdgSure('Clear all three places and their availability?',()=>{go();window.hdSheet.refresh();},{line:'Save to apply.',ok:'Clear places',danger:true})){")

    # ---- Tasks & projects
    s('function removeProject(id){', 'function removeProject(id,again){')
    s("if(!p||!confirm(`Delete the project “${p.name||'Untitled'}” and its progress log? Its meetings and action items are kept, but no longer linked to it.`))return false;",
      "if(!p||!hdgSure(`Delete the project “${p.name||'Untitled'}” and its progress log?`,again||(()=>removeProject(id)),{line:'Its meetings and action items are kept, but no longer linked to it.',ok:'Delete project',danger:true}))return false;")
    s('function removeMeeting(id){', 'function removeMeeting(id,again){')
    s("if(!m||!confirm(`Delete “${m.title||'this meeting'}”, its notes and its action items? This cannot be undone.`))return false;",
      "if(!m||!hdgSure(`Delete “${m.title||'this meeting'}”, its notes and its action items?`,again||(()=>removeMeeting(id)),{line:'This cannot be undone.',ok:'Delete meeting',danger:true}))return false;")
    s("del:isNew?null:()=>{if(removeProject(p.id))window.hdSheet.close(true);}",
      "del:isNew?null:function go(){if(removeProject(p.id,go))window.hdSheet.close(true);}")
    s("del:isNew?null:()=>{if(removeMeeting(m.id))window.hdSheet.close(true);}",
      "del:isNew?null:function go(){if(removeMeeting(m.id,go))window.hdSheet.close(true);}")
    s("else if(act==='discard-blocked'&&confirm('Discard the edit that is blocking sync?'))",
      "else if(act==='discard-blocked'&&hdgSure('Discard the edit that is blocking sync?',()=>onClick(e),{ok:'Discard edit',danger:true}))")

    # ---- team photos and nicknames
    s("if(!canEditPhoto(btn.dataset.st,btn.dataset.sc)||!hdSheet.close())return;",
      "if(!canEditPhoto(btn.dataset.st,btn.dataset.sc)||!hdSheet.close(false,()=>window.hdgPhotoDialog(btn)))return;")
    s("del:hdgLeaderPhoto(target.name)?()=>{if(confirm('Remove this photo?'))remove();}:null,",
      "del:hdgLeaderPhoto(target.name)?function go(){if(hdgSure('Remove this photo?',go,{ok:'Remove photo',danger:true}))remove();}:null,")
    s("if(b&&!confirm('Clear the nicknames of '+(b.dataset.who||'this member')+'?'))e.stopPropagation();",
      "if(b&&!hdgSure('Clear the nicknames of '+(b.dataset.who||'this member')+'?',()=>b.click(),{ok:'Clear nicknames',danger:true}))e.stopPropagation();")

    # ---- the v769 sheet: discarding, deleting, moving to past Exco
    s('function close(force){\n if(!cur)return true;', 'function close(force,again){\n if(!cur)return true;')
    s("if(!force&&changed()&&!confirm('Discard your unsaved changes?'))return false;",
      "if(!force&&changed()&&!hdgSure('Discard your unsaved changes?',again||(()=>close()),{ok:'Discard',danger:true}))return false;")
    s('make();if(!close())return false;', 'make();if(!close(false,()=>open(o)))return false;')
    for call, fn in (("if((id&&!club)||!hdSheet.close())return;", "openClub(id)"),
                     ("if(!hdSheet.close())return;\n const form=$('officerForm')", "openOfficer(id,clubNumber)"),
                     ("if(!hdSheet.close())return;\n blankMember(clubId)", "openNewMember(clubId)"),
                     ("if((id&&!p)||!hdSheet.close())return;", "openProspect(id,areaCode)")):
        s(call, call.replace('hdSheet.close()', f'hdSheet.close(false,()=>{fn})'))
    head = p.html.find('function openMember(key){')
    at = p.html.find('if(!hdSheet.close())return;', head)
    if head < 0 or at < 0 or at - head > 900:
        p.missing.append('sheet close in openMember')
    else:
        p.html = p.html[:at] + 'if(!hdSheet.close(false,()=>openMember(key)))return;' + p.html[at + len('if(!hdSheet.close())return;'):]
    s("if(om){if(close())window.hdDirOpenMember?.(om.dataset.openMember);return;}",
      "if(om){const go=()=>{if(close(false,go))window.hdDirOpenMember?.(om.dataset.openMember);};go();return;}")
    s("if(close())openMember(key);return;}", "const go=()=>{if(close(false,go))openMember(key);};go();return;}")
    s("if(!b||!close())return;", "if(!b)return;const go=()=>{if(!close(false,go))return;")
    end = p.html.find("const go=()=>{if(!close(false,go))return;")
    if end >= 0:
        stop = p.html.find('\n', end)
        stop_at = p.html.find('});', stop)
        p.html = p.html[:stop_at] + '};go();' + p.html[stop_at:]
    s("window.hdSheet?.close();if(window.hdSheet?.isOpen())return;\n resetVisitReportForm();",
      "window.hdSheet?.close(false,()=>newReport(club,round));if(window.hdSheet?.isOpen())return;\n resetVisitReportForm();")
    s("window.hdSheet?.close();if(window.hdSheet?.isOpen())return;\n editVisitReport(id);",
      "window.hdSheet?.close(false,()=>editReport(id));if(window.hdSheet?.isOpen())return;\n editVisitReport(id);")
    s("if(o.del)out.del=()=>{if(confirm((o.delLabel||'Delete')+'?'))o.del();};",
      "if(o.del)out.del=function go(){if(hdgSure((o.delLabel||'Delete')+'?',go,{ok:o.delLabel||'Delete',danger:true}))o.del();};")
    s("run:()=>{\n   if(changed()&&!confirm('Move to past Exco without saving your other changes?'))return;",
      "run:function go(){\n   if(changed()&&!hdgSure('Move to past Exco without saving your other changes?',go,{ok:'Move to past Exco'}))return;")
    # sheet delete buttons that check the record is gone before they close
    for call, fn in (('deleteClub(club.id);', 'deleteClub(club.id,go);'),
                     ('deleteOfficerRecord(o.id);', 'deleteOfficerRecord(o.id,go);'),
                     ('deleteMemberRecord(m.key);', 'deleteMemberRecord(m.key,go);'),
                     ('deleteProspect(p.id);', 'deleteProspect(p.id,go);'),
                     ('deleteReport(r.id);', 'deleteReport(r.id,go);')):
        s('()=>{' + call, 'function go(){' + fn)
    s("else if(name==='del'){ui.pop='';deleteReport(id);if(!(db.reports||[]).some(x=>x.id===id)){ui.sel='';ui.open=false;}render();}",
      "else if(name==='del'){ui.pop='';const go=()=>{deleteReport(id,go);if(!(db.reports||[]).some(x=>x.id===id)){ui.sel='';ui.open=false;}render();};go();}")

    # ---- manual task delete (offline build only: the website build has no deleteManualTask)
    if 'function deleteManualTask(id){' in p.html:
        s('function deleteManualTask(id){', 'function deleteManualTask(id,again){')
        s('if(!confirm(`Delete task "${t.title}"?`))return;',
          'if(!hdgSure(`Delete task "${t.title}"?`,again||(()=>deleteManualTask(id)),{ok:\'Delete task\',danger:true}))return;')
        s("else if(act==='del-task'){deleteManualTask(id);render(true);}",
          "else if(act==='del-task'){const go=()=>{deleteManualTask(id,go);render(true);};go();}")
        p.tell("'This task was assigned by the Division Director.")

    # ---- Table Topics pictures (Meetings screen)
    s("if(!filled(bd.items[picked])||!confirm('Remove this picture and prompt?'))return;",
      "if(!filled(bd.items[picked])||!hdgSure('Remove this picture and prompt?',()=>onClick(e),{ok:'Remove',danger:true}))return;")


def alerts(p):
    t = p.tell
    t("'Community members can view the Division calendar.", 2)
    t("'Area Directors can only add special meetings")
    t("'This appointment is already in the team.'", 2)
    p.swap("pageIndex+1}`:''}.png`,blob,'image/png')}catch(e){alert(", "pageIndex+1}`:''}.png`,blob,'image/png')}catch(e){hdgAlert(")
    t("'Original .eml is not stored for this report.'")
    head = p.html.find('async function exportCommunityCalendarPptx(){')
    at = p.html.find('alert(', head)
    if head < 0 or at < 0 or at - head > 200:
        p.missing.append('alert in exportCommunityCalendarPptx')
    else:
        p.html = p.html[:at] + 'hdgAlert(' + p.html[at + 6:]
    t("'Full app data imported successfully and saved.'", how='hdgNotice')
    t("`Import cancelled. Existing data was kept.", 2)
    t("'Data imported successfully and saved.'", how='hdgNotice')
    t("'Core Division TLI sessions")
    t("'Could not read this file. For Apple Numbers")
    t("'Choose a membership file first.'")
    t("'Member Name is mapped to Club Name.")
    t("'Map Member Name / Member Number")
    t("'Map either Club Number or Club Name.'")
    p.swap("alert(`Membership synced:", "(unmatched.length||nameless.length?hdgAlert:hdgNotice)(`Membership synced:")
    t("'Could not read officer file.'")
    t("'Choose an Exco file first.'")
    t("'Officer name is mapped to the same column")
    t("'Map officer name, position, and club number/name.'")
    p.swap("alert(`Exco import complete:", "(unmatched.length||replaced.length?hdgAlert:hdgNotice)(`Exco import complete:")
    t("'This snapshot is older than the stored official source date")
    t("'No recognizable club rows were found in this CSV.'")
    t("`Blocked: ${date} is older than stored source date")
    t("`Workbook export failed.")
    t("'All saved table column widths have been reset.'", how='hdgNotice')
    t("`Could not export the Instagram PNG:")
    t("'Select a meeting first.');try{await commit(")
    t("'Select a meeting first.');if(file.size>80*1024*1024)")
    t("'Could not save deck: '")
    t("'Could not clear deck: '")
    t("'Please use a file under 80 MB.'")
    t("'Could not save: '+(e.message||e));}setTimeout(build,60);")
    t("'That picture could not be read. Try a JPG or PNG.');}}\n function onClick")
    t("'That picture could not be read. Use a PNG with a transparent background.'")
    t("'The contest or eligible contestants changed.")
    t("'Unable to save this poster.")
    t("'Could not save that choice. Please try again.'", only='hdg-member-import')
    t("'The report could not be made. Your data is unaffected.'")
    p.swap("function toast(text){window.hdgToast?window.hdgToast(text):alert(text);}", "function toast(text){hdgAlert(text);}")


def apply(html):
    p = Patch(html)
    confirms(p)
    alerts(p)
    if p.missing:
        raise SystemExit('pop-up swaps that did not match:\n  ' + '\n  '.join(p.missing))
    return p.html
