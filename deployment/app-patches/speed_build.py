#!/usr/bin/env python3
"""Speed plan, stages 1 and 2 (owner-approved 30 Dec 2026): run on a finished community build at release time.

    python3 -I deployment/app-patches/speed_build.py <vNNN-community.html> <out-dir>

Writes into <out-dir> (never inside docs/):
  vNNN-community.html    the core app: same app, with an opening screen on top until it is ready, and the parts
                         below taken out
  extras-<sha16>.json    the parts taken out: libraries for exports and PDF reading, and big picture packs.
                         Named by its content, so a release that does not change them reuses the copy each browser
                         already keeps. Upload it next to the app in the private bucket with a leader-only policy.

The opening screen matches the website's (docs/cloud-sync.js, #hdg-opening). It hides the half-built page while the
app's late styles and data load (the "ghost" the owner saw), and goes away when the app's data is open, when the
app asks for a sign-in, or after 30 seconds at the latest.

Each part moved out is checked: libraries are only used inside functions that first test that they exist; picture
packs are pure `window.NAME=` assignments read later with a fallback (checked by running them in JavaScriptCore).
The offline file and the member channel are not changed by this script.
"""
import hashlib, json, os, re, subprocess, sys, tempfile

JSC = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'

# Whole <script> blocks to move, found by how they start. Order in the extras file follows the page order.
LIBRARY_BLOCKS = {
    'jszip': '<script>/* Embedded JSZip for PPTX export and offline XLSX import */',
    'pptxgenjs': '<script>/* Embedded PptxGenJS for offline/local-file reliability */',
    'pdfjs': '<script>/**\n * @licstart The following is the entire license notice for the\n * JavaScript code in this page',
}
# Picture packs: <script id="..."> blocks holding only window.NAME="data:..." / window.NAME={...} assignments.
PICTURE_BLOCKS = ['v481-bsc-qr', 'v480-bsc-logo', 'v501-logos', 'v504-btc-logos', 'v737-default-photos', 'v739-flags']
# JSON read on demand by d87Data() (it tries again while the element is missing).
JSON_BLOCKS = ['hdg-d87-geo']
# The PDF worker statement sits at the top of a mixed block; only that statement moves.
WORKER_START = 'pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([Uint8Array.from(atob("'
WORKER_END = '"),c=>c.charCodeAt(0))],{type:"text/javascript"}));'

BOOT_HEAD = r'''<style id="hdg-boot-style">
#hdg-boot{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:24px;color:#fff;
 background:radial-gradient(110% 80% at 50% 0%,#0a5a86 0,#004165 40%,#00283f 100%);font:16px/1.5 'Source Sans 3','Segoe UI',Arial,sans-serif}
/* The app hides everything but the sign-in form until signed in; the cover must stay visible. */
#hdg-boot#hdg-boot{visibility:visible!important}
html.hdg-boot-maroon #hdg-boot{background:radial-gradient(110% 80% at 50% 0%,#8e2a3b 0,#5c0f1c 40%,#3b0104 100%)}
html.hdg-booting,html.hdg-booting body{overflow:hidden}
#hdg-boot .b-box{width:min(520px,100%);text-align:center}
#hdg-boot .b-logo{display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:34px;text-align:left}
#hdg-boot .b-logo i{width:40px;height:40px;border-radius:11px;background:#772432;display:grid;place-items:center;font:800 19px Montserrat,'HDG Montserrat',sans-serif;font-style:normal}
#hdg-boot .b-logo b{display:block;font:800 18px/1.1 Montserrat,'HDG Montserrat',sans-serif}
#hdg-boot .b-logo em{font-style:normal;color:#f2df74;font-weight:600;font-size:13px}
#hdg-boot h2{font:800 30px/1.2 Montserrat,'HDG Montserrat',sans-serif;margin:0 0 6px}
#hdg-boot p{color:#c6d6e4;font-size:17px;margin:0 0 30px}
#hdg-boot ol{list-style:none;margin:0;padding:8px 22px;text-align:left;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:18px}
#hdg-boot li{display:grid;grid-template-columns:28px 1fr;gap:12px;align-items:center;padding:13px 0;border-top:1px solid rgba(255,255,255,.1)}
#hdg-boot li:first-child{border-top:0}
#hdg-boot li span{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;box-sizing:border-box;background:#2f9e6a}
#hdg-boot li span:after{content:"";width:5px;height:10px;border:solid #fff;border-width:0 2px 2px 0;transform:translateY(-1px) rotate(45deg)}
#hdg-boot li.now span{background:none;border:3px solid rgba(255,255,255,.25);border-top-color:#f2df74;animation:hdg-boot-spin .9s linear infinite}
#hdg-boot li.now span:after{display:none}
@keyframes hdg-boot-spin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){#hdg-boot li.now span{animation:none}}
</style>
<script id="hdg-boot-script">
/* Speed plan (30 Dec 2026): the opening screen stays on top until the app's data is open. */
(function(){
 var html=document.documentElement;html.classList.add('hdg-booting');
 try{if(localStorage.getItem('hdg_theme_v622')==='maroon')html.classList.add('hdg-boot-maroon');}catch(e){}
 var started=Date.now(),done=false;
 function finish(why){
  if(done)return;done=true;
  try{(window.__hdgBootLog=window.__hdgBootLog||[]).push(why+' '+Math.round(performance.now()));}catch(e){}
  var cover=document.getElementById('hdg-boot');if(cover)cover.remove();
  html.classList.remove('hdg-booting');
  if(why==='ready'){
   try{if(typeof window.HDGAppReady==='function')window.HDGAppReady();}catch(e){}
   loadExtras();
  }
 }
 function loadExtras(){
  var want=window.__HDG_EXTRAS__;if(!want)return;
  if(typeof window.HDGLoadExtras!=='function'){console.warn('Extras loader missing; export and PDF tools unavailable.');return;}
  window.HDGLoadExtras(want.name,want.sha).then(function(text){
   var parts=JSON.parse(text).parts||[];
   parts.forEach(function(part){
    try{
     var el=document.createElement('script');
     if(part.type==='json'){el.type='application/json';el.id=part.id;el.textContent=part.text;document.body.appendChild(el);}
     else{el.dataset.extra=part.id;el.textContent=part.text;document.head.appendChild(el);}
    }catch(e){console.warn('Extra part failed',part.id,e);}
   });
   window.__HDG_EXTRAS_READY__=true;
   try{window.dispatchEvent(new Event('hdg-extras-ready'));}catch(e){}
   try{if(typeof window.render==='function')window.render();}catch(e){console.warn('Redraw after extras failed',e);}
  }).catch(function(e){console.warn('Extras could not be loaded:',e&&e.message);});
 }
 function check(){
  if(done)return;
  var body=document.body;
  if(body&&document.readyState!=='loading'){
   var booting=body.classList.contains('storage-booting');
   if(!booting&&body.classList.contains('hdg-authorized'))return finish('ready');
   var gate=document.getElementById('hdg-cloud-gate'),msg=document.getElementById('hdg-auth-message');
   if(gate&&!gate.hidden&&msg&&msg.textContent.trim())return finish('signin');
   var signedIn=false;try{for(var i=0;i<sessionStorage.length;i++)if(String(sessionStorage.key(i)).indexOf('hdg.cloud.session.v1')===0)signedIn=true;}catch(e){}
   if(gate&&!gate.hidden&&!signedIn&&window.HDGCloud)return finish('signin');
   // Opened without the cloud (local test copy): ready once the storage check is done.
   if(!booting&&!gate&&!window.HDGCloud)return finish('ready');
  }
  if(Date.now()-started>30000)return finish('timeout');
  setTimeout(check,120);
 }
 setTimeout(check,120);
 window.HDGBootFinish=finish;
})();
</script>
'''

BOOT_BODY = ('<div id="hdg-boot" role="status" aria-live="polite"><div class="b-box">'
             '<div class="b-logo"><i>G</i><span><b>Hello Division G</b><em>One Big Family</em></span></div>'
             '<h2 id="hdg-boot-title">Welcome back</h2><p>Getting your dashboard ready…</p>'
             '<ol><li><span></span>Signed in</li><li><span></span>Access checked</li><li><span></span>Downloaded the app</li>'
             '<li class="now"><span></span>Opening your Division data</li></ol></div></div>'
             '<script>(function(){try{for(var i=0;i<sessionStorage.length;i++){var k=sessionStorage.key(i);'
             'if(k&&k.indexOf("hdg.cloud.session.v1")===0){var u=(JSON.parse(sessionStorage.getItem(k))||{}).user||{};'
             'var n=String((u.user_metadata||{}).display_name||"").replace(/[<>]/g,"").trim().split(/\\s+/)[0].slice(0,24);'
             'if(n)document.getElementById("hdg-boot-title").textContent="Welcome back, "+n;break;}}}catch(e){}})();</script>')


def fail(msg):
    sys.exit('speed_build: ' + msg)


def script_block_at(s, start):
    end = s.find('</script>', start)
    if end < 0:
        fail('unclosed script at %d' % start)
    open_end = s.index('>', start) + 1
    return start, open_end, end, end + len('</script>')


def is_pure_window_assignment(code):
    """Run the block with only a plain `window` object; it must finish and add nothing but window properties."""
    probe = ('var window={};var __before=Object.getOwnPropertyNames(this).length;\n' + code +
             '\n;var __after=Object.getOwnPropertyNames(this).length;'
             'print(JSON.stringify({keys:Object.keys(window),extra:__after-__before}));')
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f:
        f.write(probe)
        path = f.name
    try:
        out = subprocess.run([JSC, path], capture_output=True, text=True, timeout=60)
    finally:
        os.unlink(path)
    if out.returncode != 0 or not out.stdout.strip():
        return False, out.stderr.strip()[:200]
    info = json.loads(out.stdout.strip().splitlines()[-1])
    return bool(info['keys']) and info['extra'] == 0, info


def main():
    if len(sys.argv) != 3:
        fail('usage: speed_build.py <vNNN-community.html> <out-dir>')
    src, out_dir = sys.argv[1], sys.argv[2]
    docs = os.path.realpath(os.path.join(os.path.dirname(__file__), '..', '..', 'docs'))
    if os.path.realpath(out_dir).startswith(docs):
        fail('refusing to write inside docs/')
    name = os.path.basename(src)
    m = re.fullmatch(r'(v\d+)-community\.html', name)
    if not m:
        fail('expected a vNNN-community.html file')
    s = open(src, encoding='utf-8').read()
    if 'hdg-cloud-adapter' not in s or ('window.__HDG_APP_RELEASE__="%s-community";' % m.group(1)) not in s:
        fail('not a connected community build')
    if 'hdg-boot-script' in s:
        fail('already processed')
    raw_before = len(s.encode('utf-8'))

    cuts = []  # (start, end, part)
    for pid, head in LIBRARY_BLOCKS.items():
        at = s.find(head)
        if at < 0 or s.find(head, at + 1) >= 0:
            fail('library block %s not found exactly once' % pid)
        a, oe, ce, b = script_block_at(s, at)
        cuts.append((a, b, {'id': pid, 'type': 'js', 'text': s[oe:ce]}))
    for pid in PICTURE_BLOCKS + JSON_BLOCKS:
        tag = '<script id="%s"' % pid
        at = s.find(tag)
        if at < 0 or s.find(tag, at + 1) >= 0:
            fail('block %s not found exactly once' % pid)
        a, oe, ce, b = script_block_at(s, at)
        code = s[oe:ce]
        if pid in JSON_BLOCKS:
            if 'type="application/json"' not in s[a:oe]:
                fail('%s is not a JSON block' % pid)
            json.loads(code)
            cuts.append((a, b, {'id': pid, 'type': 'json', 'text': code}))
        else:
            ok, info = is_pure_window_assignment(code)
            if not ok:
                fail('%s is not a pure picture pack: %s' % (pid, info))
            cuts.append((a, b, {'id': pid, 'type': 'js', 'text': code}))
    w = s.find(WORKER_START)
    if w < 0 or s.find(WORKER_START, w + 1) >= 0:
        fail('PDF worker statement not found exactly once')
    we = s.index(WORKER_END, w) + len(WORKER_END)
    cuts.append((w, we, {'id': 'pdfjs-worker', 'type': 'js', 'text': s[w:we]}))

    cuts.sort(key=lambda c: c[0])
    for (a1, b1, _), (a2, _b2, _p) in zip(cuts, cuts[1:]):
        if a2 < b1:
            fail('overlapping parts')
    parts = [c[2] for c in cuts]
    extras_text = json.dumps({'version': 1, 'parts': parts}, ensure_ascii=False, separators=(',', ':'))
    sha = hashlib.sha256(extras_text.encode('utf-8')).hexdigest()
    extras_name = 'extras-%s.json' % sha[:16]

    out = []
    pos = 0
    for a, b, part in cuts:
        out.append(s[pos:a])
        out.append('/* moved to %s: %s */' % (extras_name, part['id']) if part['id'] == 'pdfjs-worker' else '')
        pos = b
    out.append(s[pos:])
    core = ''.join(out)

    # Opening screen: style and script at the very top of <head>, the cover right after <body>.
    head = re.search(r'<head[^>]*>', core)
    body = re.search(r'<body[^>]*>', core)
    if not head or not body:
        fail('head/body not found')
    core = core[:head.end()] + BOOT_HEAD + core[head.end():]
    body = re.search(r'<body[^>]*>', core)
    core = core[:body.end()] + BOOT_BODY + core[body.end():]
    marker = '<script id="hdg-extras-ref">window.__HDG_EXTRAS__=%s;</script>' % json.dumps({'name': extras_name, 'sha': sha})
    end_body = core.rfind('</body>')
    if end_body < 0:
        fail('</body> not found')
    core = core[:end_body] + marker + core[end_body:]

    os.makedirs(out_dir, exist_ok=True)
    core_path = os.path.join(out_dir, name)
    extras_path = os.path.join(out_dir, extras_name)
    with open(core_path, 'w', encoding='utf-8') as f:
        f.write(core)
    with open(extras_path, 'w', encoding='utf-8') as f:
        f.write(extras_text)
    print(json.dumps({
        'core': core_path, 'core_mb': round(len(core.encode('utf-8')) / 1e6, 2), 'before_mb': round(raw_before / 1e6, 2),
        'extras': extras_path, 'extras_mb': round(len(extras_text.encode('utf-8')) / 1e6, 2), 'extras_sha256': sha,
        'parts': [p['id'] for p in parts]}, indent=1))


if __name__ == '__main__':
    main()
