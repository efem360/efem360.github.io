"""Native Chromium audio decoding/reader behavior using only synthetic CV pages.
Run: PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chromium python3 backend/portfolio-free/test-page-turn-audio.py
"""
import base64, hashlib, http.server, io, json, os, threading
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
instrument="""(()=>{
 const stats=window.__pageAudio={starts:[],decodes:[],overlaps:0,active:0};
 const active=new Set(),start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
 AudioBufferSourceNode.prototype.start=function(...a){if(active.size)stats.overlaps++;active.add(this);stats.active=active.size;stats.starts.push(this.buffer.duration);this.addEventListener("ended",()=>{active.delete(this);stats.active=active.size},{once:true});return start.apply(this,a)};
 AudioBufferSourceNode.prototype.stop=function(...a){active.delete(this);stats.active=active.size;return stop.apply(this,a)};
 const decode=AudioContext.prototype.decodeAudioData;
 AudioContext.prototype.decodeAudioData=function(...a){return decode.apply(this,a).then(b=>{stats.decodes.push(b.duration);return b})};
})();"""
def click(page,sel,mobile):
 node=page.locator(sel)
 if mobile:node.tap()
 else:node.click()
def starts(page):return page.evaluate("window.__pageAudio.starts")
def expect_sound(page,n,cover):
 page.wait_for_function("n=>window.__pageAudio.starts.length>=n",arg=n,timeout=3500)
 vals=starts(page);assert len(vals)==n,vals
 assert (1.1<vals[-1]<1.7) if cover else (.3<vals[-1]<.7),vals
def settled(page):page.wait_for_timeout(800)
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE"),headless=True,args=["--no-sandbox","--no-zygote","--disable-gpu","--disable-software-rasterizer","--use-gl=disabled","--disable-vulkan"])
  for mobile,lang in [(False,"tr"),(True,"en")]:
   ctx=browser.new_context(viewport={"width":390 if mobile else 1440,"height":844 if mobile else 900},is_mobile=mobile,has_touch=mobile,reduced_motion="no-preference")
   ctx.route("https://script.google.com/**",api);ctx.route("https://efem360-portfolio-preview.kemalkalender18.workers.dev/**",api);ctx.add_init_script(instrument)
   pg=ctx.new_page();pg.goto(origin+"/cv/"+lang+"/",wait_until="domcontentloaded");pg.locator("#page-sound").wait_for(state="visible",timeout=15000);pg.locator("#jump option").nth(6).wait_for(timeout=15000,state="attached");pg.wait_for_timeout(200)
   assert starts(pg)==[],starts(pg)
   click(pg,"#turn-right",mobile);expect_sound(pg,1,True);settled(pg)
   click(pg,"#turn-right",mobile);expect_sound(pg,2,False);settled(pg)
   click(pg,"#turn-left",mobile);expect_sound(pg,3,False);settled(pg)
   click(pg,"#turn-left",mobile);expect_sound(pg,4,False);settled(pg)
   # A return to cover is ordinary interior sound; a new cover opening is C.
   click(pg,"#turn-right",mobile);expect_sound(pg,5,True)
   click(pg,"#next",mobile);expect_sound(pg,6,False);settled(pg)
   stats=pg.evaluate("window.__pageAudio");assert stats["overlaps"]==0,stats
   assert len(stats["decodes"])==2,stats
   for selector in ("#plus","#minus","#qr","#qr","#view"):
    click(pg,selector,mobile);pg.wait_for_timeout(220);assert len(starts(pg))==6
   pg.locator(".stage").evaluate("e=>{e.scrollTop+=180;e.scrollLeft+=80}");pg.wait_for_timeout(200);assert len(starts(pg))==6
   click(pg,"#view",mobile);settled(pg);assert len(starts(pg))==6
   click(pg,"#page-sound",mobile);assert pg.locator("#page-sound").get_attribute("aria-pressed")=="false"
   click(pg,"#prev",mobile);settled(pg);assert len(starts(pg))==6
   pg.reload(wait_until="domcontentloaded");pg.locator("#page-sound").wait_for(state="visible",timeout=15000)
   assert pg.locator("#page-sound").get_attribute("aria-pressed")=="false";assert starts(pg)==[]
   click(pg,"#page-sound",mobile);assert pg.locator("#page-sound").get_attribute("aria-pressed")=="true"
   # Fresh deep-link hydration is silent, and a manual turn from interior plays B.
   pg.goto(origin+"/cv/"+lang+"/?deep=1#page=3",wait_until="domcontentloaded");pg.locator("#page-sound").wait_for(state="visible",timeout=15000);pg.wait_for_timeout(200);assert starts(pg)==[]
   click(pg,"#turn-right",mobile);expect_sound(pg,1,False);settled(pg)
   print(lang,"mobile" if mobile else "desktop","PASS: exact MP3 decode, cover C/interior B, reverse, rapid no overlap, mute persistence, silent zoom/QR/reading/deep-link",flush=True)
   ctx.close()
  browser.close()
finally:srv.shutdown()
