# الصليب المائل: موضع كل سهم على الشاشة يوافق اتجاه المشي فيها، في كل دوران ومقاس
exec(open('t107.py').read().split("with sync_playwright() as p:")[0])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); errs=[]
    for w,h,fs,t in [(1100,760,0,'d'),(390,800,1,'m'),(800,390,1,'l'),(390,800,0,'n'),(820,1180,1,'t')]:
        pg=b.new_page(viewport={"width":w,"height":h}); pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.goto("http://127.0.0.1:%d/treasure.html"%port); pg.evaluate("v=>{document.getElementById('codeIn').value=v;document.getElementById('bCode').click()}","KENZ-E0000B"); pg.wait_for_timeout(700)
        if fs: pg.evaluate("TR_TEST.setFS(true)"); pg.wait_for_timeout(500)
        ok=0
        for step in range(5):
            if step: pg.evaluate("document.getElementById('%s').click()"%("rotR" if step<4 else "rotL")); pg.wait_for_timeout(1000)
            ok+=pg.evaluate("""()=>{const r=document.querySelector('.dp').getBoundingClientRect(),W=TR_TEST.W,c=TR_TEST.P(W.x,W.y,0),D=[['north',0,-1],['east',1,0],['south',0,1],['west',-1,0]];
              return D.filter(([k,a,b])=>{const q=document.querySelector('.dp [data-k='+k+']').getBoundingClientRect(),dx=q.left+q.width/2-r.left-r.width/2,dy=q.top+q.height/2-r.top-r.height/2,p=TR_TEST.P(W.x+a,W.y+b,0);
              const e=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);
              return Math.sign(Math.round(dx))===Math.sign(p[0]-c[0])&&Math.sign(Math.round(dy))===Math.sign(p[1]-c[1])&&e&&e.closest('[data-k='+k+']')}).length}""")
            if step==0: pg.screenshot(path="/tmp/mk/dp_%s.png"%t)
        print(t,"arrows match",ok,"/ 20"); 
    pg.close(); pg=b.new_page(viewport={"width":1000,"height":720}); pg.goto("http://127.0.0.1:%d/treasure.html"%port); pg.evaluate("localStorage.setItem('tr_rot','2')"); pg.reload(); pg.evaluate("v=>{document.getElementById('codeIn').value=v;document.getElementById('bCode').click()}","KENZ-E0000B"); pg.wait_for_timeout(1000)
    print("saved rotation",pg.evaluate("[TR_TEST.ROT,getComputedStyle(document.querySelector('.dp')).getPropertyValue('--a')]"),errs)
