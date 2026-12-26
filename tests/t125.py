# الراعي والحيوان الضائع والحيوانات
exec(open('t107.py').read().split("with sync_playwright() as p:")[0])
OLD=open('/home/claude/kenz/treasure.html').read(); open('/home/claude/quiz/_old.html','w').write(OLD)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1000,"height":720}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300]))
    old=b.new_page(); U="http://127.0.0.1:%d/"%port
    pg.emulate_media(reduced_motion="reduce"); pg.goto(U+"treasure.html"); old.goto(U+"_old.html")
    for m in "EMHBI":
        n=30; J="([m,n])=>{var o=[];for(var s=1;s<=n;s++){var g=TR_TEST.generate(m,s*977);var M=g.M.map(r=>r.slice()),h=g.npcs.filter(x=>x.id=='herd')[0];if(h){M[h.hy][h.hx]=0;M[h.y][h.x]=0}o.push([!!h,JSON.stringify(M)+JSON.stringify(g.S)+JSON.stringify(g.npcs.filter(x=>x.id!='herd'))])}return o}"
        a=pg.evaluate(J,[m,n]); c=old.evaluate(J,[m,n])
        print(m,"herd",sum(x[0] for x in a),"/",n,"old map unchanged",sum(x[1]==y[1] for x,y in zip(a,c)),"/",n)
    # رحلة محفوظة قديمة
    old.evaluate("v=>{document.getElementById('codeIn').value=v;document.getElementById('bCode').click()}","KENZ-E0000B"); old.wait_for_timeout(700)
    pg.context; sv=old.evaluate("localStorage.getItem('tr_trip4')"); pg.evaluate("v=>localStorage.setItem('tr_trip4',v)",sv); pg.reload(); pg.wait_for_timeout(300); pg.click("#bResume"); pg.wait_for_timeout(300)
    print("old save: npc tile",pg.evaluate("(()=>{var W=TR_TEST.W,h=W.G.npcs.filter(x=>x.id=='herd')[0];return h&&[W.M[h.y][h.x],W.M[h.hy][h.hx]]})()"))
    for m in "EMHBI":
        pg.evaluate("()=>TR_TEST.showStart()"); pg.evaluate("v=>{document.getElementById('codeIn').value=v;document.getElementById('bCode').click()}","KENZ-%s0000B"%m); pg.wait_for_timeout(900)
        h=pg.evaluate("TR_TEST.W.G.npcs.filter(x=>x.id=='herd')[0]"); T=lambda x,y:(pg.evaluate("([x,y])=>TR_TEST.tap({x:x,y:y})",[x,y]),waitidle(pg,False),pg.wait_for_timeout(150))
        T(h['x'],h['y']); bub=pg.inner_text(".bub"); pg.screenshot(path="/tmp/mk/h_%s1.png"%m); pg.click(".bub .acc")
        T(*h['lost']); f=pg.evaluate("[TR_TEST.W.pet,TR_TEST.W.q.herd]"); 
        pg.evaluate("TR_TEST.persist&&TR_TEST.persist()"); T(h['x'],h['y']+2); d=pg.evaluate("(()=>{var W=TR_TEST.W,o=TR_TEST.ANI.pet;return Math.abs(W.x-o.x)+Math.abs(W.y-o.y)})()")
        pg.screenshot(path="/tmp/mk/h_%s2.png"%m); qs=pg.inner_text(".qs")
        T(h['x'],h['y']); r=pg.evaluate("[TR_TEST.W.q.herd,TR_TEST.W.gems,TR_TEST.W.pet,TR_TEST.ANI.l.length]"); pg.click("#sOk")
        print(m,bub.split("\n")[1][:75],"|",f,"follow dist",d,qs,r)
    # حركة عادية: زمن الإطار، والدوران
    pg.close(); pg=b.new_page(viewport={"width":1100,"height":760}); pg.on("pageerror",lambda e:errs.append(str(e)[:300])); pg.goto(U+"treasure.html")
    for m in "EMH":
        pg.evaluate("()=>TR_TEST.showStart()"); pg.evaluate("v=>{document.getElementById('codeIn').value=v;document.getElementById('bCode').click()}","KENZ-%s0000B"%m); pg.wait_for_timeout(1500)
        bad=0
        for _ in range(12):
            pg.wait_for_timeout(300); bad+=pg.evaluate("TR_TEST.ANI.l.filter(o=>TR_TEST.W.M[o.y][o.x]!==0).length")
        print(m,"animals",pg.evaluate("TR_TEST.ANI.l.length"),"on bad tiles",bad)
        a=pg.evaluate("(()=>{var W=TR_TEST.W;return TR_TEST.ANI.l.filter(o=>!o.pet).sort((a,b)=>Math.abs(a.x-W.x)+Math.abs(a.y-W.y)-Math.abs(b.x-W.x)-Math.abs(b.y-W.y))[0]})()")
        pg.evaluate("([x,y])=>TR_TEST.tap({x:x,y:y})",[a['x'],a['y']]); waitidle(pg,False); pg.wait_for_timeout(400)
        for _ in range(3): pg.evaluate("document.getElementById('zIn').click()")
        pg.wait_for_timeout(300); pg.screenshot(path="/tmp/mk/h_%sn.png"%m)
    print(errs)
import os; os.remove('/home/claude/quiz/_old.html')
