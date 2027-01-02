"""Native Chromium fullscreen/navigation recovery using only synthetic CV pages.
Run: PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chromium python3 backend/portfolio-free/test-cv-navigation.py
"""
import base64, hashlib, http.server, io, json, os, threading, time
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

docs=Path(__file__).resolve().parents[2]/"docs"
expected={"cover-planish.mp3":"7694d2172da6635285ba7e88905594f5861ff4e6e4dda9a2d1eb482fd37127b7","interior-valenspire.mp3":"a499792f28649a2e63bb30ec71e185e6df01651a3730ce51d9d093c2f0c63efc"}
for name,digest in expected.items(): assert hashlib.sha256((docs/"cv/audio"/name).read_bytes()).hexdigest()==digest
class Static(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(docs),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),Static)
threading.Thread(target=srv.serve_forever,daemon=True).start()
origin=f"http://127.0.0.1:{srv.server_port}"
def raster(n):
 im=Image.new("RGB",(1555,2200),"white");ImageDraw.Draw(im).text((80,80),f"FIXTURE {n}",fill="black")
 b=io.BytesIO();im.save(b,"WEBP",quality=96);return base64.b64encode(b.getvalue()).decode()
pages=[{"n":i,"mime":"image/webp","data":raster(i)} for i in range(1,8)]
manifest={"pages":7,"width":1555,"height":2200}
rows=[{"kind":"cv","id":x*32,"personId":"kemal","language":lang,"displayName":"Fixture","title":"Synthetic CV"} for x,lang in [("a","tr"),("b","en")]]
def api(route):
 u=urlsplit(route.request.url)
 if u.hostname not in ("script.google.com","script.googleusercontent.com","efem360-portfolio-preview.kemalkalender18.workers.dev"):route.abort();return
 q=parse_qs(u.query);op=q.get("op",[""])[0]
 if op=="open":
  row=next(c for c in rows if c["language"]==q["lang"][0]);out={"ok":True,"mode":"bundle","id":row["id"],"catalog":{"schemaVersion":3,"cvs":rows,"certificates":[]},"manifest":manifest,"pages":pages}
 elif op=="catalog":out={"ok":True,"schemaVersion":3,"cvs":rows,"certificates":[]}
 else:out={"ok":False}
 route.fulfill(json=out,headers={"Access-Control-Allow-Origin":"*","Content-Type":"application/json","Cache-Control":"no-store"})

# Add a fixture-only interruption to the real bundled PageFlip instance.
instrument="""(() => {
const P=St.PageFlip.prototype, original=P.flipNext, state=P.getState, destroy=P.destroy;
window.__cvFreeze={armed:false,stalled:null,rebuilt:0};
P.flipNext=function(...args){if(window.__cvFreeze.armed){window.__cvFreeze.armed=false;window.__cvFreeze.stalled=this;return;}return original.apply(this,args)};
P.getState=function(){return this===window.__cvFreeze.stalled?'flipping':state.call(this)};
P.destroy=function(...a){if(this===window.__cvFreeze.stalled){window.__cvFreeze.stalled=null;window.__cvFreeze.rebuilt++}return destroy.apply(this,a)};
})();"""
def wait_check(pg,expression,timeout=5000):
 deadline=time.monotonic()+timeout/1000
 while time.monotonic()<deadline:
  if pg.evaluate(expression):return
  pg.wait_for_timeout(100)
 raise AssertionError("Timed out: "+expression)
def test_native(browser,lang):
 ctx=browser.new_context(viewport={'width':1440,'height':900})
 ctx.route('https://script.google.com/**',api);ctx.route('https://efem360-portfolio-preview.kemalkalender18.workers.dev/**',api)
 ctx.route('**/vendor/page-flip.2.0.7.min.js',lambda r:r.fulfill(body=(docs/'cv/vendor/page-flip.2.0.7.min.js').read_text()+instrument,content_type='application/javascript'))
 pg=ctx.new_page();pg.goto(origin+'/cv/'+lang+'/',wait_until='domcontentloaded')
 pg.locator('#hide-toolbar').wait_for(timeout=15000)
 pg.locator('#next').click();pg.wait_for_timeout(800)
 pg.locator('#prev').click();pg.wait_for_timeout(800)
 assert pg.locator('#jump').input_value()=='page-1'
 # A true browser fullscreen request, not a mock. Headless Escape is not
 # guaranteed to generate browser chrome events, so verify physical exit too.
 pg.locator('#full').click()
 wait_check(pg,'() => (!!document.fullscreenElement)',timeout=5000)
 pg.locator('#hide-toolbar').click();wait_check(pg,"() => (document.querySelector('.controls').inert)")
 for i in range(2):
  pg.locator('#turn-right').click();pg.wait_for_timeout(800)
 pg.locator('#turn-left').click();pg.wait_for_timeout(800)
 pg.locator('#show-toolbar').click();wait_check(pg,"() => (!document.querySelector('.controls').inert)")
 pg.locator('#full').click();wait_check(pg,'() => (!document.fullscreenElement)')
 pg.locator('#full').click();wait_check(pg,'() => (!!document.fullscreenElement)')
 pg.keyboard.press('Escape')
 if pg.evaluate('!!document.fullscreenElement'):
  pg.locator('#full').click();wait_check(pg,'() => (!document.fullscreenElement)')
  print(lang,'Escape sent; headless did not expose browser chrome exit, toolbar exit verified',flush=True)
 else: print(lang,'Escape exited fullscreen',flush=True)
 pg.locator('#jump').select_option('page-1');pg.wait_for_timeout(850);assert pg.locator('#jump').input_value()=='page-1'
 pg.evaluate('window.__cvFreeze.armed=true')
 pg.locator('#next').click()
 pg.locator('#hide-toolbar').click()
 wait_check(pg,'() => (window.__cvFreeze.rebuilt===1)',timeout=5000)
 wait_check(pg,"() => (document.querySelector('.controls').inert)",timeout=5000)
 assert pg.locator('#jump').input_value()=='page-1'
 pg.locator('#show-toolbar').click();wait_check(pg,"() => (!document.querySelector('.controls').inert)")
 pg.locator('#next').click();pg.wait_for_timeout(1000);assert pg.locator('#jump').input_value()!='page-1'
 pg.locator('#qr').click();assert pg.locator('#qr-img').evaluate('i=>i.src.startsWith("data:image/")')
 pg.locator('#qr').click()
 pg.locator('#plus').click();assert pg.locator('#zoom-level').inner_text()=='125%'
 pg.locator('#minus').click()
 pg.locator('#view').click();pg.locator('#hd-page').wait_for(state='visible')
 assert pg.locator('#page-sound').is_enabled()
 assert pg.locator('.cv-language-toggle').is_visible()
 pg.evaluate('window.cvPageProvider.close()');ctx.close()
 print(lang,'PASS native mixed fullscreen, toolbar, stalled recovery, page preservation, QR, zoom, reading, sound, language',flush=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--disable-gpu'])
 try:
  for lang in ('tr','en'):test_native(browser,lang)
 finally:browser.close();srv.shutdown()
