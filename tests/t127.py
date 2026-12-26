# الأسهم جهات ثابتة من كل اتجاه ومع كل دوران، والخروف الصغير هو الضائع
exec(open('t107.py').read().split("with sync_playwright() as p:")[0])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); errs=[]; pg=b.new_page(viewport={"width":1000,"height":720}); pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.emulate_media(reduced_motion="reduce"); pg.goto("http://127.0.0.1:%d/treasure.html"%port)
    pg.evaluate("v=>{document.getElementById('codeIn').value=v;document.getElementById('bCode').click()}","KENZ-E0000B"); pg.wait_for_timeout(700)
    st=lambda:pg.evaluate("[TR_TEST.W.x,TR_TEST.W.y,TR_TEST.W.d]"); n=bad=0
    c=pg.evaluate("(()=>{var M=TR_TEST.W.M;for(var y=2;y<28;y++)for(var x=2;x<28;x++){var o=1;for(var a=-1;a<2;a++)for(var b=-1;b<2;b++)if(M[y+a][x+b]!==0)o=0;if(o)return [x,y]}})()"); tap(pg,*c); print("center",c,st())
    for rot in range(4):
        pg.evaluate("n=>TR_TEST.rot(n)",rot)
        for face in range(4):
            for how in ("btn","key"):
                for d in range(4):
                    man(pg,[F[face]]); a=st()
                    if how=="btn": pg.dispatch_event('.dp button[data-k="%s"]'%F[d],"pointerdown",{"pointerId":1}); pg.dispatch_event('.dp button[data-k="%s"]'%F[d],"pointerup",{"pointerId":1})
                    else: pg.keyboard.press(["ArrowUp","ArrowRight","ArrowDown","ArrowLeft"][d])
                    waitidle(pg,False); z=st(); n+=1; bad+= z!=[a[0]+D[d][0],a[1]+D[d][1],d]
                    man(pg,[F[(d+2)%4],"move"])
    print("moves",n,"wrong",bad)
    for m in "EMHBI":
        pg.evaluate("()=>TR_TEST.showStart()"); pg.evaluate("v=>{document.getElementById('codeIn').value=v;document.getElementById('bCode').click()}","KENZ-%s0000B"%m); pg.wait_for_timeout(700); print(m,"lost:",pg.evaluate("TR_TEST.ANI.pet.k"))
        if m=="E":
            pg.evaluate("TR_TEST.rot(0)"); h=pg.evaluate("TR_TEST.W.G.npcs.filter(x=>x.id=='herd')[0]"); tap(pg,*h['lost'])
            for _ in range(4): pg.evaluate("document.getElementById('zIn').click()")
            pg.wait_for_timeout(900); pg.screenshot(path="/tmp/mk/lamb.png")
    print(errs)
