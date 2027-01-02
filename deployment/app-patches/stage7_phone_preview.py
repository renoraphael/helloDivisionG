"""Create a separate synthetic-only iPhone workspace. Never installs or signs the app."""
import argparse
from pathlib import Path
from shutil import copytree, ignore_patterns

parser = argparse.ArgumentParser()
parser.add_argument('source',type=Path)
parser.add_argument('output',type=Path)
args = parser.parse_args()
if args.output.exists() or args.source.resolve() in args.output.resolve().parents:
    raise SystemExit('Choose a new destination outside the source')
copytree(args.source,args.output,ignore=ignore_patterns('.git','xcuserdata','DerivedData','build'))
root=args.output/'Hello Division G Beta'
for filename in ('CloudSync.swift','VisitWrite.swift'):
    p=root/filename
    s=p.read_text()
    if filename=='CloudSync.swift':
        a=s.index('nonisolated static var current: CloudEnvironment {')
        b=s.index('    var baseURL:',a)
        s=s[:a]+'nonisolated static var current: CloudEnvironment { .test }\n'+s[b:]
        a=s.index('                let token = try await validToken()',s.index('if mode == "leader", selected == "G"'))
        b=s.index('                payload = data;',a)
        s=s[:a]+"""                guard let row = try await rpc("hdg_stage7_state", [:]) as? [String:Any],
                      let data = row["payload"] as? [String:Any], let rev = row["revision"] as? Int
                else { throw CloudError.notLeader(mode) }
"""+s[b:]
    method='saveContestPlacement' if filename=='CloudSync.swift' else 'saveVisitReports'
    a=s.index('        for _ in 0..<3 {',s.index('func '+method))
    b=s.index('            var results =' if filename=='CloudSync.swift' else '            let result = Self.applyVisits',a)
    s=s[:a]+"""        do {
            guard let row = try await rpc("hdg_stage7_state", [:]) as? [String:Any],
                  row["mode"] as? String == "records", let payload = row["payload"] as? [String:Any],
                  var database = payload["database"] as? [String:Any]
            else { throw VisitError(message: "This dashboard is read-only.") }
            let original = database
            var changes = [[String:Any]]()
"""+s[b:]
    a=s.index('            payload["database"] = database',a)
    b=s.index('            try? await openWorkspace',a)
    patch="""            let prior = original["contestResults"] as? [String:Any]
            changes.append(["type":"section", "section":"contestResults", "key":scope,
                            "before":prior?[scope] ?? NSNull(), "value":bucket])
""" if filename=='CloudSync.swift' else """
            let prior = original["reports"] as? [[String:Any]] ?? []
            for report in database["reports"] as? [[String:Any]] ?? [] {
                guard let id = report["id"] as? String else { throw VisitError(message:"Missing visit identifier.") }
                let old = prior.first { $0["id"] as? String == id }
                if let old, NSDictionary(dictionary: old).isEqual(to: report) { continue }
                changes.append(["type":"report","key":id,"before":(old as Any?) ?? NSNull(),"value":report])
            }
            let clubs = original["clubs"] as? [[String:Any]] ?? []
            for club in database["clubs"] as? [[String:Any]] ?? [] {
                let key = Self.clubKey(club["number"])
                guard let old = clubs.first(where: { Self.clubKey($0["number"]) == key }) else { continue }
                for field in ["adVisitNov2026","adVisitMay2027"] where club[field] as? Bool != old[field] as? Bool {
                    changes.append(["type":"club","key":key,"field":field,"before":old[field] ?? NSNull(),"value":club[field] ?? NSNull()])
                }
            }
"""
    s=s[:a]+patch+"""            if !changes.isEmpty {
                _ = try await rpc("hdg_stage7_apply", ["p_request_id":UUID().uuidString,"p_changes":changes])
            }
"""+s[b:]
    a=s.index('        throw ',s.index('            try? await openWorkspace',a))
    b=s.index('\n',a)
    s=s[:a]+s[b:]
    if '/rest/v1/hdg_sync_state' in s or '/rpc/hdg_save_web_state' in s:
        raise SystemExit('Unexpected legacy code')
    p.write_text(s)
