# البوابات: الشكل، وفتح كل باب
exec(open('t107.py').read().split("with sync_playwright() as p:")[0])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); errs=[]
    for w,h,t in [(1129,700,'d'),(375,667,'m'),(820,1180,'t')]:
        pg=b.new_page(viewport={"width":w,"height":h}); pg.on("pageerror",lambda e:errs.append(str(e)))
        U="http://127.0.0.1:%d/treasure.html"%port; pg.goto(U); pg.wait_for_timeout(300); pg.screenshot(path="/tmp/mk/g_%s.png"%t); print(t,"overflow",pg.evaluate("document.documentElement.scrollWidth-innerWidth"))
        pg.click(".dA"); pg.wait_for_timeout(700); print("A levels",pg.is_visible("#lgrid")); pg.click("#bBackDoors")
        for c,m in (("dB","B"),("dC","I")):
            pg.click("."+c); pg.wait_for_timeout(1500); print(c,pg.evaluate("TR_TEST.W.G.mode")==m); pg.evaluate("TR_TEST.showStart()")
    print(errs)
