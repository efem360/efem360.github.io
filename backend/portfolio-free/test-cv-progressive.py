"""Native Chrome synthetic WebP only. Validate progressive raster first paint and full reader."""
import asyncio, base64, http.server, io, os, threading, time
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from PIL import Image, ImageDraw
from playwright.async_api import async_playwright
docs=Path(__file__).resolve().parents[2]/"docs"
class Static(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(docs),**kw)
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),Static)
threading.Thread(target=srv.serve_forever,daemon=True).start()
origin=f"http://127.0.0.1:{srv.server_port}"
def raster(n):
 im=Image.new("RGB",(1555,2200),"white");ImageDraw.Draw(im).text((80,80),f"SYNTHETIC FIXTURE {n}",fill="black")
 b=io.BytesIO();im.save(b,"WEBP",quality=96);return base64.b64encode(b.getvalue()).decode()
pages=[{"n":i,"mime":"image/webp","data":raster(i)} for i in range(1,8)]
manifest={"pages":7,"width":1555,"height":2200}
rows=[{"kind":"cv","id":x*32,"personId":"kemal","language":lang,"displayName":"Fixture","title":"Synthetic CV"} for x,lang in [("a","tr"),("b","en")]]
cat={"schemaVersion":3,"cvs":rows,"certificates":[]}

async def run_case(browser,lang,mode):
 ctx=await browser.new_context(viewport={"width":1440,"height":900})
 requests=[];expected=next(x for x in rows if x["language"]==lang)
 async def route(r):
  u=urlsplit(r.request.url)
  if u.hostname=="127.0.0.1":await r.continue_();return
  if u.hostname not in ("script.google.com","script.googleusercontent.com","efem360-portfolio-preview.kemalkalender18.workers.dev"):
   await r.abort();return
  q=parse_qs(u.query);op=q.get("op",[""])[0];requests.append((op,q.get("n",[""])[0]))
  if op=="open":
   await asyncio.sleep(.05 if mode=="fast" else 5)
   if mode=="gone":out={"ok":True,"mode":"not-found","catalog":{"schemaVersion":3,"cvs":[],"certificates":[]}}
   else:out={"ok":True,"mode":"bundle","id":expected["id"],"catalog":cat,"manifest":manifest,"pages":pages}
  elif op=="catalog":await asyncio.sleep(.15);out={"ok":True,**cat}
  elif op=="manifest":
   assert q["id"][0]==expected["id"];await asyncio.sleep(.10);out={"ok":True,**manifest}
  elif op=="page":
   assert q["id"][0]==expected["id"];n=int(q["n"][0]);await asyncio.sleep(.25)
   out={"ok":True,"mime":"image/webp","data":pages[n-1]["data"] if mode!="bad" else "invalid"}
  else:out={"ok":False}
  await r.fulfill(json=out,headers={"Access-Control-Allow-Origin":"*","Content-Type":"application/json","Cache-Control":"no-store"})
 await ctx.route("**/*",route)
 pg=await ctx.new_page();started=time.monotonic();await pg.goto(origin+"/cv/"+lang+"/"+("#page=4" if mode=="deep" else ""),wait_until="domcontentloaded")
 if mode in ("slow","deep","gone"):
  await pg.locator(".cv-progressive-cover-image").wait_for(state="visible",timeout=4000)
  first=time.monotonic()-started
  assert await pg.locator(".reader").is_hidden()
  assert await pg.locator(".cv-progressive-cover-image").evaluate("i=>i.naturalWidth===1555&&i.naturalHeight===2200&&i.src.startsWith('blob:')")
  assert ("page","4" if mode=="deep" else "1") in requests
  assert first<4
 if mode=="gone":
  await pg.locator(".cv-progressive-cover-image").wait_for(state="detached",timeout=8000)
  assert await pg.locator(".reader").is_hidden()
  print(lang,mode,"PASS provisional cover revoked on authoritative not-found",flush=True)
 else:
  await pg.locator("#hide-toolbar").wait_for(state="visible",timeout=12000)
  ready=time.monotonic()-started
  assert await pg.locator(".cv-progressive-cover-image").count()==0
  if mode=="fast":assert [x[0] for x in requests]==["open"],requests
  elif mode=="bad":assert ("page","1") in requests and not await pg.locator(".cv-progressive-cover-image").count()
  else:assert first+1<ready,(first,ready)
  assert await pg.locator("#book .paper img").count()==7
  assert await pg.locator("#jump").input_value()==("page-4" if mode=="deep" else "page-1")
  await pg.locator("#next").click();await pg.wait_for_timeout(850)
  assert await pg.locator("#jump").input_value()!=("page-4" if mode=="deep" else "page-1")
  await pg.locator("#hide-toolbar").click();await pg.locator("#show-toolbar").wait_for(state="visible");await pg.locator("#show-toolbar").click()
  await pg.locator("#qr").click();assert await pg.locator("#qr-img").evaluate("i=>i.src.startsWith('data:image/')")
  await pg.locator("#qr").click();assert await pg.locator("#page-sound").is_enabled()
  await pg.locator("#plus").click();assert await pg.locator("#zoom-level").inner_text()=="125%"
  await pg.locator("#minus").click();await pg.locator("#view").click();await pg.locator("#hd-page").wait_for(state="visible")
  print(lang,mode,"PASS",f"first={first:.3f}s " if mode in ("slow","deep") else "",f"full={ready:.3f}s",requests,flush=True)
 await ctx.close()
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE"),headless=True,args=["--no-sandbox","--disable-gpu"])
  try:
   for lang,mode in [("tr","slow"),("en","deep"),("tr","fast"),("en","bad"),("tr","gone")]:await run_case(browser,lang,mode)
  finally:await browser.close();srv.shutdown()
asyncio.run(main())
