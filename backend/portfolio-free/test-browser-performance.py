import os,json,base64,io,threading,http.server,time
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
# Synthetic documents only; run with Python Pillow + Playwright/Chromium.
repo=Path(__file__).resolve().parents[2]/'docs'
class Static(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(repo),**kw)
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Static)
threading.Thread(target=server.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(server.server_port)
def raster(n):
 im=Image.new('RGB',(1555,2200),'white');d=ImageDraw.Draw(im);d.rectangle((100,100,1455,400),fill=(30,90,140));d.text((150,150),f'SYNTHETIC PAGE {n}',fill='white');b=io.BytesIO();im.save(b,'WEBP',quality=96);return base64.b64encode(b.getvalue()).decode()
pages=[{'n':i,'mime':'image/webp','data':raster(i)} for i in range(1,8)]
cv=[dict(kind='cv',id='a'*32,personId='kemal',language='tr',displayName='Test',title='Synthetic CV'),dict(kind='cv',id='b'*32,personId='kemal',language='en',displayName='Test',title='Synthetic CV')]
cert=[]
for code,count in [('1',1),('4',10),('5',2),('10',7),('2',39)]:
 for i in range(count):
  cert.append(dict(kind='document',id=f'{len(cert)+1:032x}',title=f'Synthetic document {len(cert)+1}',category='certificate',institution='Fixture institution '+code,icon=dict(code=code,src='/assets/badges/institutions/'+code+'.webp')))
m=dict(pages=7,width=1555,height=2200);ops=[];hold=False;pending=[]
def api(route):
 q=parse_qs(urlsplit(route.request.url).query);op=q.get('op',[''])[0];ops.append(op)
 if op=='open':
  row=next(c for c in cv if c['language']==q['lang'][0]);out=dict(ok=True,mode='bundle',id=row['id'],catalog=dict(schemaVersion=3,cvs=cv,certificates=[]),manifest=m,pages=pages)
 elif op=='institutions':
  out=dict(ok=True,schemaVersion=1,institutions=list({d['institution']:{'institution':d['institution'],'icon':d['icon']} for d in cert}.values()))
 elif op=='catalog':
  out=dict(ok=True,schemaVersion=3,cvs=cv,certificates=cert)
  if hold:pending.append((route,out));return
 elif op=='badges':out=dict(ok=True,schemaVersion=1,google=[],github=[])
 elif op=='preview':out=dict(ok=True,manifest=dict(m,pages=1),mime=pages[0]['mime'],data=pages[0]['data'])
 else:out=dict(ok=False)
 route.fulfill(json=out,headers={'Access-Control-Allow-Origin':'*','Content-Type':'application/json','Cache-Control':'no-store'})
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--no-zygote','--disable-gpu','--disable-software-rasterizer','--use-gl=disabled','--disable-vulkan'])
 for lang,mobile in [('tr',False),('en',True)]:
  ctx=browser.new_context(viewport={'width':390 if mobile else 1440,'height':844 if mobile else 900},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce');ctx.route('https://script.google.com/**',api)
  pg=ctx.new_page();ops.clear();pg.goto(origin+'/cv/'+lang+'/',wait_until='domcontentloaded');pg.locator(".reader").wait_for(state="visible",timeout=15000);pg.locator("#jump option").nth(6).wait_for(state="attached",timeout=15000)
  assert ops==['open'],ops
  assert pg.locator('#book img').first.evaluate('i=>i.naturalWidth')==1555
  pg.locator('#turn-right').click();pg.wait_for_timeout(200);assert '2' in pg.locator('#status').inner_text()
  pg.locator('#qr').click();assert pg.locator('#qr-img').evaluate('i=>i.src.startsWith("data:image/")')
  pg.locator('#qr').click();pg.locator('#view').click();pg.locator("#hd-page").wait_for(state="visible");pg.wait_for_timeout(250);assert pg.locator("#hd-page").evaluate("i=>i.naturalWidth") == 1555
  pg.evaluate("window.cvPageProvider.close()");ctx.close();print(lang,'PASS: one opening request, seven HD pages, flip, QR, reading and session cleanup',flush=True)
 for mobile in (False,True):
  ctx=browser.new_context(viewport={'width':390 if mobile else 1440,'height':844 if mobile else 900},is_mobile=mobile,has_touch=mobile);ctx.route('https://script.google.com/**',api);pg=ctx.new_page();ops.clear();hold=True;pending.clear()
  pg.goto(origin+'/tr/',wait_until='domcontentloaded')
  pg.locator('.verified-badge.documents.institution-logo:disabled').first.wait_for(timeout=15000)
  assert pg.locator('.verified-badge.documents.institution-logo:disabled').count()==5
  assert pg.locator('.verified-badges-select').input_value()=='all'
  for route,out in pending:route.fulfill(json=out,headers={'Access-Control-Allow-Origin':'*','Content-Type':'application/json','Cache-Control':'no-store'})
  hold=False
  pg.locator('.verified-badge.documents.institution-logo:not(:disabled)').first.wait_for(timeout=15000)
  assert pg.locator('.verified-badge.documents.institution-logo:not(:disabled)').count()==5
  assert pg.locator('.verified-badge.documents.institution-logo img').first.evaluate('i=>i.naturalWidth')>0
  assert pg.locator('.verified-badge').first.evaluate('b=>b.classList.contains("institution-logo")')
  pg.locator('.verified-badge.documents.institution-logo').first.click();pg.locator('.verified-document-preview:not([hidden])').wait_for(timeout=15000)
  assert ops.count('preview')==1 and 'manifest' not in ops and 'page' not in ops,ops
  assert pg.locator('.verified-document-preview').evaluate('i=>i.naturalWidth')==1555
  pg.keyboard.press('Escape');assert pg.locator('.verified-document-preview').count()==0
  print('docs',('mobile' if mobile else 'desktop'),'PASS: five real-shaped logos before delayed catalogue, first view no click, 59 docs in five groups, preview and cleanup',flush=True)
  ctx.close()
 browser.close()
server.shutdown()
