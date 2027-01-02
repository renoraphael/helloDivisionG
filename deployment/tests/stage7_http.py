"""Exercise real API routing with synthetic accounts. Run alone after test setup."""
import json, subprocess, uuid
from pathlib import Path
from test_env import TEST_REF, load_local, request, sql

if TEST_REF != 'oenawxeckerazwhvlpse':
    raise SystemExit('Synthetic project only')
cfg = load_local()
key = cfg['publishable_key']
def sign(role):
    a = cfg['accounts'][role]
    status, data = request('POST','/auth/v1/token?grant_type=password',key,
                           body={k:a[k] for k in ('email','password')})
    assert status == 200
    return data['access_token']

def rpc(user, name, data=None, ok=True):
    status, answer = request('POST','/rest/v1/rpc/'+name,key,user,data or {})
    if ok:
        assert status == 200, (name, status)
    else:
        assert status in (401,403), (name,status)
    return answer

def mode(old,new):
    rows=sql(f"update hdg_sync_private.stage7_gate set mode='{new}' where mode='{old}' returning mode")
    assert len(rows)==1 and rows[0]['mode']==new

admin, member, officer = [sign(r) for r in ('admin','member','officer')]
assert sql("select mode from hdg_sync_private.stage7_gate")[0]['mode']=='legacy'
state='hdg_stage7_state'
rpc(admin,state,ok=False)
probe='probe'+uuid.uuid4().hex
field='stage7Test'+uuid.uuid4().hex[:8]
change=Path(__file__).resolve().parents[1]/'app-patches/stage7-records.js'
def edit(row,value):
    js="""const diff=require(process.argv[1]),input=JSON.parse(require('fs').readFileSync(0,'utf8'));
const next=structuredClone(input.row.payload);next.database.clubs[0][input.field]=input.value;
process.stdout.write(JSON.stringify(diff(input.row.payload,next,input.row.shapes)));"""
    body=subprocess.check_output(['node','-e',js,str(change)],
        input=json.dumps(dict(row=row,field=field,value=value)).encode())
    changes=json.loads(body)
    assert len(changes)==1 and changes[0]['type']=='club'
    return {'p_request_id':str(uuid.uuid4()),'p_changes':changes}

def read():
    r=rpc(admin,state)
    assert r['payload']['database']['clubs'][0]['number']=='09000001'
    return r

try:
    mode('legacy','records')
    for user in (member,officer,None):
        rpc(user,state,ok=False)
    assert rpc(officer,'hdg_access_mode')=='member'
    assert 'clubs' in rpc(member,'hdg_member_community')
    old=read()
    cmd=edit(old,probe)
    rpc(member,'hdg_stage7_apply',cmd,False)
    rpc(admin,'hdg_stage7_resume',cmd,False)
    assert rpc(admin,'hdg_stage7_apply',cmd)['applied']==1
    mode('records','recovery')
    rpc(admin,'hdg_stage7_apply',cmd,False)
    assert rpc(admin,'hdg_stage7_resume',cmd)['applied']==1
    previous=read()
    assert previous['payload']['database']['clubs'][0][field]==probe
    assert rpc(admin,'hdg_stage7_resume',edit(previous,probe+'B'))['applied']==1
    mode('recovery','records')
    reloaded=read()
    assert reloaded['payload']['database']['clubs'][0][field]==probe+'B'
    print('PASS authenticated web calls, paired retry, recovery edit and return')
finally:
    sql(f"""update hdg_sync_private.stage7_gate set mode='legacy' where mode in ('records','recovery');
        delete from public.hdg_club_leader_fields where club_number='9000001' and field='{field}'""")
    assert sql("select mode from hdg_sync_private.stage7_gate")[0]['mode']=='legacy'
