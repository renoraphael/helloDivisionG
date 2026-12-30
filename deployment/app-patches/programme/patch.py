from pathlib import Path

def apply(s, marker):
    parts = Path(__file__).parent
    i = s.index(marker)
    j = s.index(' openDlg(d);\n refresh();armDirty(d);refresh();', i)
    s = s[:j]+s[j:].replace(' openDlg(d);\n refresh();armDirty(d);refresh();',' programmeSheet(d,refresh);',1)
    if 'function programmeSheet(d,refresh)' in s:
        return s
    def replace(a,b):
        nonlocal s
        assert s.count(a)==1, a
        s=s.replace(a,b)
    replace('function openDlg(d){',(parts/'editor.js').read_text()+'\n\nfunction openDlg(d){')
    replace('function changed(){\n if(!cur)return 0;', 'function changed(){\n if(!cur)return 0;\n if(cur.changeCount)return cur.changeCount();')
    replace('cur={form:o.form,home,del:o.del','cur={changeCount:o.changeCount,form:o.form,home,del:o.del')
    replace('const open=[...PANELS.values()].filter(d=>d.__isOpen);','const open=[...PANELS.values()].filter(d=>d.__isOpen&&window.hdSheet?.form()!==d);')
    replace('function canSwitch(d){return !(', 'function canSwitch(d){if(window.hdSheet?.form()===d)return hdSheet.close();return !(')
    i=s.rindex('</body>')
    return s[:i]+'<style id="programmeSheetStyle">'+(parts/'editor.css').read_text()+'</style>\n'+s[i:]
