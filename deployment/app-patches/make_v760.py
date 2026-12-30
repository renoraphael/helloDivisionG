"""Build private Contest Tracker files from v759. The v761 inputs are for an integration test only."""
from pathlib import Path
from hashlib import sha256
import argparse

ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('source',type=Path)
ap.add_argument('output',type=Path)
ap.add_argument('--integration-test',action='store_true')
args=ap.parse_args()
parts=Path(__file__).resolve().parent/'v760'
known={
 False:{'686c1db072093bfc2d5e2fafb818e6f3acc08803189f78a5c6b5710f1c1922fa',
        '0289b85424e663c99b36921b63b45db97737bea04f51c7c302fd411702b9de31'},
 True:{'df8dfe2cfbf445ed3001531eaaf4ea0f025772edaa5a078f4b04cfb3f07239b5',
       'c84840192977768ab551775b59c967922baba301147b5b85aab99673fbb471f5'}}
raw=args.source.read_bytes()
if sha256(raw).hexdigest() not in known[args.integration_test]:
    ap.error('Unexpected base file')
if args.output.resolve()==args.source.resolve() or parts.parents[2] in args.output.resolve().parents:
    ap.error('Keep the generated file outside the repository and separate from the base.')
s=raw.decode()
def cut(start,end,replacement=''):
    global s
    i=s.index(start)
    j=s.index(end,i+len(start))
    s=s[:i]+replacement+s[j:]
def swap(a,b):
    global s
    if s.count(a)!=1: raise ValueError(a)
    s=s.replace(a,b)

cut('<section id="contests" class="tab"', '<section id="presentation-tab"',(parts/'board.html').read_text())
cut("  $('contestArea').innerHTML =", '\n')
cut("$('contestForm').addEventListener('submit'", "$('settingsForm')")
cut('function renderContestSchedule(){','function uniqueContestants(')
cut('function contestWinnerSlot(', 'function contestDragStart(')
cut('function renderAreaContestResults(', 'function deleteContest(','''function renderContests(){ensureContestResults();window.hdgContest760?.()}
function renderContestSchedule(){renderContests()}
function editContest(id){window.hdgOpenContest760?.(id)}
''')
cut('/* ===== v476 Contest Update:', '/* ===== v477 Overview')
cut('<script id="v476-contest-stepper">','<script id="v477-exec-summary">')
cut('/* v701 Contest Schedule:', '/* v701 Settings controls:')
cut(" {tab:'contests',hero:",'}}];','')
# Remove the now unused final hero entry without touching the TLI entry.
s=s.replace('}},\n}}];','}}\n];',1)
cut('/* contest cards: an icon beside Chair','function wrap(name)')
swap('HEROES.forEach(decorate);decorateContestCards();','HEROES.forEach(decorate);')
cut("function boot(){refresh();const s=$('contestSchedule');","if(document.readyState", "function boot(){refresh();}\n")
cut('function renderContestScheduleV663(){','/* ---------- install ---------- */',(parts/'board.js').read_text()+'\n')
swap("if($i('contestSchedule')&&typeof roleScopedContests==='function')window.renderContestSchedule=renderContestScheduleV663;", "window.hdgContest760=board760;window.hdgOpenContest760=openContest;")
cut(" const sched=$i('contestSchedule');",'\n if(sched')
cut(" if(sched&&!$i('v663AddContest'))", '\n')
swap("$i('contestCategoryPills')?.closest('.contest-tracker-card')", "$i('progress760')")
from programme.patch import apply
s=apply(s,'function openContest(id,tab)')
idx=s.rindex('</body>')
s=s[:idx]+'<style id="v760-contests">'+(parts/'board.css').read_text()+'</style>\n'+s[idx:]
if not args.integration_test:
    s=s.replace('Hello Division G! v759','Hello Division G! v760').replace('v759-community','v760-community')
else:
    s=s.replace('Hello Division G! v761','Hello Division G! · Integration test')
args.output.write_bytes(s.encode())
print(args.output,sha256(args.output.read_bytes()).hexdigest())
