import sys
exec(open('t107.py').read().split("with sync_playwright() as p:")[0])
from playwright.sync_api import sync_playwright
def near(pg,x,y):
    pg.evaluate("([x,y])=>TR_TEST.tap({x:x,y:y})",[x,y]); waitidle(pg,False)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1000,"height":720}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    pg.emulate_media(reduced_motion="reduce")
    pg.goto("http://127.0.0.1:%d/treasure.html"%port); pg.wait_for_timeout(300)
    for m in "EMHBI":
        c=[pg.evaluate("([m,s])=>{var g=TR_TEST.generate(m,s);return g.npcs.length}",[m,sd]) for sd in range(1,21)]
        print(m,"npcs per map",c)
    for m in "EMH":
        pg.evaluate("v=>{document.getElementById('codeIn').value=v;document.getElementById('bCode').click()}","KENZ-%s0000B"%m); pg.wait_for_timeout(700)
        NP=pg.evaluate("JSON.parse(JSON.stringify(TR_TEST.W.G.npcs))")
        print(m,[n['id'] for n in NP])
        for n in [q for q in NP if q['id']!='herd']: # الراعي في t125
            near(pg,n['x'],n['y']); pg.wait_for_timeout(200)
            has=pg.is_visible(".bub")
            if n['id']=='riddle':
                pg.screenshot(path="/tmp/mk/v_%s_riddle.png"%m)
                pg.click('.bub .ch[data-k="%d"]'%n['rq']['ans']); pg.wait_for_timeout(200); pg.click("#sOk")
            else:
                if m=="E" and n['id']=='wood': pg.screenshot(path="/tmp/mk/v_E_wood.png")
                pg.click(".bub .acc"); pg.wait_for_timeout(100)
                if n['id']=='wood':
                    for lx,ly in n['logs']:
                        near(pg,lx,ly); pg.evaluate("TR_TEST.manual(['pick'])"); waitidle(pg,False)
                else:
                    near(pg,n['wx'],n['wy']); pg.evaluate("TR_TEST.manual(['pick'])"); waitidle(pg,False)
                near(pg,n['x'],n['y']); pg.wait_for_timeout(200)
                if pg.is_visible("#sOk"): pg.click("#sOk")
            print("  ",n['id'],"bubble",has,"state",pg.evaluate("JSON.stringify(TR_TEST.W.q)"),"gems",pg.evaluate("TR_TEST.W.gems"),"free",pg.evaluate("TR_TEST.W.freeHint"),"wood",pg.evaluate("TR_TEST.W.bag.wood"))
        if NP:
            h=NP[0]; pg.evaluate("TR_TEST.setFS(true)"); near(pg,h['x'],h['y']+1); pg.wait_for_timeout(300)
            for _ in range(2): pg.evaluate("document.getElementById('zIn').click()")
            pg.wait_for_timeout(400); pg.screenshot(path="/tmp/mk/v_%s.png"%m); pg.evaluate("TR_TEST.setFS(false)")
    print(errs)
