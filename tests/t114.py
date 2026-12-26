import threading, http.server, socketserver
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**k): super().__init__(*a,directory="/home/claude/quiz",**k)
    def log_message(self,*a): pass
srv=socketserver.ThreadingTCPServer(("127.0.0.1",0),Q); port=srv.server_address[1]
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":390,"height":800},is_mobile=True,has_touch=True,device_scale_factor=2)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    pg.goto("http://127.0.0.1:%d/treasure.html"%port); pg.wait_for_timeout(300)
    pg.evaluate("v=>{document.getElementById('codeIn').value=v;document.getElementById('bCode').click()}","KENZ-E0000B"); pg.wait_for_timeout(900)
    pg.evaluate("TR_TEST.setFS(true)"); pg.wait_for_timeout(500)
    st=lambda: pg.evaluate("[TR_TEST.W.x,TR_TEST.W.y,TR_TEST.W.d, TR_TEST.W.steps||0]")
    print("css", pg.evaluate("getComputedStyle(document.querySelector('.dp button')).touchAction"))
    bb=pg.locator('.dp button[data-k="north"]').bounding_box(); cx,cy=bb["x"]+bb["width"]/2,bb["y"]+bb["height"]/2
    s0=st(); pg.touchscreen.tap(cx,cy); pg.wait_for_timeout(500); s1=st(); print("tap",s0,s1)
    pg.touchscreen.tap(cx,cy); pg.wait_for_timeout(60); pg.touchscreen.tap(cx,cy); pg.wait_for_timeout(600); print("double",st(),"scale",pg.evaluate("visualViewport.scale"))
    # hold via mouse pointer
    s0=st(); pg.mouse.move(cx,cy); pg.mouse.down(); pg.wait_for_timeout(1500); pg.mouse.up(); pg.wait_for_timeout(500); s1=st(); print("hold north",s0,s1)
    bb=pg.locator('.dp button[data-k="east"]').bounding_box(); rx,ry=bb["x"]+bb["width"]/2,bb["y"]+bb["height"]/2
    s0=st(); pg.mouse.move(rx,ry); pg.mouse.down(); pg.wait_for_timeout(1200); pg.mouse.up(); pg.wait_for_timeout(500); s1=st(); print("hold east",s0,s1)
    s0=st(); pg.mouse.move(cx,cy); pg.mouse.down(); pg.wait_for_timeout(900); pg.mouse.up(); pg.wait_for_timeout(500); print("hold north2",s0,st(), pg.inner_text("#msg")[:50])
    s0=st(); pg.wait_for_timeout(800); print("stopped", s0==st(), errs)
