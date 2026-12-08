"""Build private v686 from a verified v685 file."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
patches = Path(__file__).resolve().parent
data = args.source.read_bytes()
if args.source.resolve()==args.output.resolve() or args.output.resolve().is_relative_to(patches.parents[1]/'docs'):
    parser.error('Use a separate private output path')
if sha256(data).hexdigest() not in {
    'f7cef59c6ff5cad5afa0c52c8142b8cfb3b148c0f63f5c966e93cf81c051c48c',
    '7c5ba645143519194af84ed95d382be91cf24fd0b1fa515c75de38284e5ab5ba',
    '540c561a42a3fb9c09f3120a4ffb2eec13b9a23c82f92222b1df1feb41297e6e',
}:
    parser.error('Expected a verified v685 build')
html = data.decode()
def replace_once(old, new):
    global html
    if html.count(old) != 1:
        raise ValueError('Unexpected project editor markup')
    html = html.replace(old, new)


# The importer resolves recognizable names first. Supply the selected name as well
# as the code so that a previous imported name cannot win on the next render.
replace_once('data-code="${esc(p.code)}"><span class="tm-picker-project-code">',
             'data-code="${esc(p.code)}" data-project-name="${esc(p.name)}"><span class="tm-picker-project-code">')
replace_once('activePicker.input.value=btn.dataset.code;agendaStandardProjectChanged(activePicker.input);closeCompactPicker();', """
      const input=activePicker.input;
      const row=input.closest('.agenda-speaker-edit-row');
      const name=row.querySelector('.agenda-sp-project-name');
      if(name)name.value=btn.dataset.projectName;
      input.value=btn.dataset.code;
      agendaStandardProjectChanged(input);
      closeCompactPicker();
      input.dispatchEvent(new Event('change',{bubbles:true}));
    """.strip())
# Use the same durable speaker draft save as a manual timing edit.
replace_once("if(!input?.matches?.('.agenda-sp-time')||input.readOnly)return;",
             """const pickedProject=event.type==='change' && input?.matches?.('.agenda-sp-project-num');
  if(!pickedProject && (!input?.matches?.('.agenda-sp-time')||input.readOnly))return;""")
replace_once("function agendaReadSpeakerEditor(){\n  return [...document.querySelectorAll('#agendaSpeakerEditor .agenda-speaker-edit-row')].map(row=>{",
             "function agendaReadSpeakerEditor(rows=document.querySelectorAll('#agendaSpeakerEditor .agenda-speaker-edit-row')){\n  return [...rows].map(row=>{")
replace_once("""  const speakers=agendaReadSpeakerEditor();
  record.speakers=speakers.map((s,i)=>Object.assign({},record.speakers?.[i]||{},s));""",
             """  if(pickedProject){
    const index=Number(row.dataset.speakerIndex);
    if(!Number.isInteger(index)||!record.speakers?.[index])return;
    Object.assign(record.speakers[index],agendaReadSpeakerEditor([row])[0]);
  }else{
    const speakers=agendaReadSpeakerEditor();
    record.speakers=speakers.map((s,i)=>Object.assign({},record.speakers?.[i]||{},s));
  }""")
for name in ('Hello Division G! v685','v685-community','v685-member'):
    html = html.replace(name,name.replace('v685','v686'))
args.output.write_text(html)
