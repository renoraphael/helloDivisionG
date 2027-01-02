// swift deployment/tests/stage7_webkit.swift /path/to/synthetic-adapter.js
import Foundation
import AppKit
import WebKit

final class Probe: NSObject, WKScriptMessageHandler {
    var result: String?
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        result = message.body as? String
    }
}
let app = NSApplication.shared
let adapter = try String(contentsOfFile: CommandLine.arguments[1], encoding: .utf8)
guard adapter.contains("oenawxeckerazwhvlpse.supabase.co"), !adapter.contains("ovmdhkrkogivlvjnbqpj.supabase.co") else {exit(2)}
let code = """
const rows = {database:{clubs:[{number:'09000001',demo:0}]}, settings:{}};
let saved=false, applied=false, offline=true, ids=[], mode="records";
const response = v=>new Response(JSON.stringify(v), {status:200,headers:{'content-type':'application/json'}});
window.fetch = async (url,opt)=>{
 if(url.includes('hdg_stage7_state'))return response({revision:7,mode,shapes:{},payload:rows});
 if(url.includes('hdg_officer_access'))return response([]);
 if(url.includes('hdg_stage7_apply')||url.includes('hdg_stage7_resume')){
  let job=JSON.parse(opt.body);
  ids.push(job.p_request_id);
  if(offline)throw Error('offline');
  if(mode==='recovery'&&!url.includes('hdg_stage7_resume'))return new Response('{}',{status:403});
  let change=job.p_changes[0];
  applied=change.type==='club'&&change.key==='9000001'&&change.before===0&&change.value===1;
  return response({applied:1,setAside:0});
 }
 throw Error('Unexpected request');
};
let db={ui:{}}, DURABLE_STORAGE={}, DURABLE_STORE='test';
const durablePutRecord=async row=>{if(row.request)saved=true;};
const durableOpenDb=async()=>({transaction:()=>({objectStore:()=>({getAll:()=>{
 let req={result:[]};setTimeout(()=>req.onsuccess(),0);return req;
}})})});
const initializeDurableStorage=async()=>{},waitForDurableSave=async()=>{};
let durableCommitRaw=async()=>{};
const prepareDashboardData=x=>x, canonicalStoragePayload=x=>x;
const setStorageBootGate=()=>{}, normalizeDashboardRoleState=()=>{},applyDashboardUser=()=>{},render=()=>{};
sessionStorage.setItem('hdg.cloud.session.v1:https://oenawxeckerazwhvlpse.supabase.co',JSON.stringify({access_token:'fixture',user:{id:'fixture'}}));
window.HDG_TEST_KEY='test';
\(adapter)
(async()=>{
 await HDGCloud.boot();
 if(!db.database)throw Error('boot');
 db.database.clubs[0].demo=1;
 await durableCommitRaw('',db,{});
 await HDGCloud.queue.flush();
 if(!saved||!HDGCloud.queue.snapshot())throw Error('offline');
 offline=false;mode='recovery';
 await HDGCloud.queue.flush();
 if(!applied||ids.length!==3||new Set(ids).size!==1||HDGCloud.queue.snapshot())throw Error('replay');
 window.webkit.messageHandlers.check.postMessage('pass');
})().catch(e=>window.webkit.messageHandlers.check.postMessage(e.message));
"""
for width in [390, 1280] {
    let probe = Probe()
    let config = WKWebViewConfiguration()
    config.websiteDataStore = .nonPersistent()
    config.userContentController.add(probe, name: "check")
    let web = WKWebView(frame: NSRect(x: 0, y: 0, width: width, height: 840),configuration:config)
    let safeCode = code.replacingOccurrences(of: "</script>",with: #"<\/script>"#)
    web.loadHTMLString("<!doctype html><body><script>\(safeCode)</script></body>",baseURL:URL(string:"https://localhost/"))
    let limit=Date().addingTimeInterval(10)
    while probe.result == nil && Date() < limit {
        RunLoop.main.run(until:Date().addingTimeInterval(0.05))
    }
    print(width,probe.result ?? "timeout")
    if probe.result != "pass" {exit(1)}
}
