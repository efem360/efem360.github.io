/* Public, credential-free GitHub repository snapshot; not a Google Analytics request. */
(() => {
  const scopes=[...document.querySelectorAll('.project-statistics,.profile-stat-shell')];
  if(!scopes.length)return;
  const unavailable=scopes[0].dataset.unavailable||'Unavailable';
  const scoped=selector=>scopes.flatMap(scope=>[...scope.querySelectorAll(selector)]);
  // Visitor panels are sibling overlays, not controls nested inside navigation links.
  for(const shell of document.querySelectorAll('.profile-stat-shell')){
    const link=shell.querySelector('.profile-link'),toggle=shell.querySelector('.profile-stat-toggle'),panel=shell.querySelector('.profile-stat-panel'),close=shell.querySelector('.profile-stat-close');
    if(!link||!toggle||!panel||!close)continue;
    let priorInert=false;
    const show=open=>{
      if(open===!panel.hidden)return;
      if(open){priorInert=link.inert;link.inert=true;panel.hidden=false;toggle.tabIndex=-1;toggle.setAttribute('aria-expanded','true');close.focus({preventScroll:true})}
      else{panel.hidden=true;link.inert=priorInert;toggle.removeAttribute('tabindex');toggle.setAttribute('aria-expanded','false');toggle.focus({preventScroll:true})}
    };
    toggle.addEventListener('click',()=>show(true));close.addEventListener('click',()=>show(false));
    shell.addEventListener('keydown',event=>{if(event.key==='Escape'&&!panel.hidden){event.preventDefault();show(false)}});
  }
  // Each disclosure is an overlay in its own card. Native summary handles
  // keyboard activation; expanding it cannot influence document flow.
  for(const disclosure of document.querySelectorAll('.project-statistics')){
    const card=disclosure.closest('.project-card'),summary=disclosure.querySelector('summary'),close=disclosure.querySelector('.project-stat-close');
    if(!card||!summary||!close)continue;
    const links=disclosure.parentElement,content=links.parentElement;
    const front=[...card.children].filter(node=>node!==content)
      .concat([...content.children].filter(node=>node!==links),[...links.children].filter(node=>node!==disclosure));
    const prior=new Map();
    let wasOpen=false;
    const sync=()=>{
      const open=disclosure.open;
      if(open===wasOpen)return;
      wasOpen=open;summary.setAttribute('aria-expanded',String(open));
      if(open){
        for(const node of front){prior.set(node,node.inert);node.inert=true}
        summary.tabIndex=-1;close.focus({preventScroll:true});
      }else{
        for(const [node,value] of prior)node.inert=value;
        prior.clear();summary.removeAttribute('tabindex');summary.focus({preventScroll:true});
      }
    };
    disclosure.addEventListener('toggle',sync);
    close.addEventListener('click',()=>{disclosure.open=false;sync()});
    disclosure.addEventListener('keydown',event=>{if(event.key==='Escape'&&disclosure.open){event.preventDefault();disclosure.open=false;sync()}});
  }
  // Publication channels use native in-card disclosures with independent links.
  for(const disclosure of document.querySelectorAll('.distribution-choice')){
    const summary=disclosure.querySelector('summary'),close=disclosure.querySelector('.distribution-choice-close');
    if(!summary||!close)continue;
    const subtitle=summary.querySelector('small');
    const projectLabel=document.querySelector('label[for="collab-project"]')?.textContent.trim();
    const options=disclosure.querySelectorAll('.distribution-choice-panel>a').length;
    if(subtitle&&projectLabel&&options)subtitle.textContent=projectLabel+' · '+new Intl.NumberFormat(document.documentElement.lang||'en').format(options);
    let wasOpen=false;
    const sync=()=>{
      if(disclosure.open===wasOpen)return;
      wasOpen=disclosure.open;
      summary.setAttribute('aria-expanded',String(wasOpen));
      if(wasOpen){summary.tabIndex=-1;close.focus({preventScroll:true})}
      else{summary.removeAttribute('tabindex');summary.focus({preventScroll:true})}
    };
    const dismiss=()=>{disclosure.open=false;sync()};
    disclosure.addEventListener('toggle',sync);
    close.addEventListener('click',dismiss);
    disclosure.addEventListener('keydown',event=>{if(event.key==='Escape'&&disclosure.open){event.preventDefault();dismiss()}});
  }
  // Unavailable is not zero. Normalize placeholders even before the first fetch.
  for(const missing of scoped('[data-stat-state="missing"],.stat-unavailable')){
    missing.textContent='—';missing.setAttribute('aria-label',unavailable);missing.title=unavailable;
  }
  const keys={'greasy.scripts':'scripts','greasy.installs':'installs','greasy.daily_installs':'daily_installs','firefox.daily_users':'daily_users','firefox.weekly_downloads':'weekly_downloads','edge.active_installs':'active_installs','edge.ratings':'ratings','chrome.downloads':'downloads','chrome.releases':'releases','chrome.release_asset_downloads':'release_asset_downloads','ytmh.stars':'stars','ytmh.forks':'forks','userscripts.stars':'stars','userscripts.forks':'forks','ytmh_traffic.views':'views','userscripts_releases.releases':'releases','userscripts_releases.release_asset_downloads':'release_asset_downloads','userscripts_traffic.views':'views','speech.stars':'stars','speech.forks':'forks','speech_releases.releases':'releases','speech_releases.release_asset_downloads':'release_asset_downloads','speech_traffic.views':'views','gmh.stars':'stars','gmh.forks':'forks','gmh_releases.releases':'releases','gmh_releases.release_asset_downloads':'release_asset_downloads','gmh_traffic.views':'views','gmh_firefox.daily_users':'daily_users','gmh_firefox.weekly_downloads':'weekly_downloads','gmh_edge.active_installs':'active_installs','gmh_edge.ratings':'ratings','gmh_chrome.downloads':'downloads','bio.visitors':'visitors','analytics.visitors':'visitors'};
  const raw='https://raw.githubusercontent.com/efem360/efem360.github.io/main/docs/assets/store-stats.json';
  let loading=false, latest=-Infinity;
  const render=snapshot=>{
    if(!snapshot||typeof snapshot.checked_at!=='string'||!snapshot.metrics||typeof snapshot.metrics!=='object')return;
    const stamp=new Date(snapshot.checked_at),ms=stamp.getTime();
    if(!Number.isFinite(ms)||ms<latest||ms>Date.now()+300000)return;
    latest=ms;
    const time=document.querySelector('#store-stats-time');
    if(time){time.dateTime=stamp.toISOString();time.textContent=stamp.toISOString().slice(0,16).replace('T',' ')}
    const formatter=new Intl.NumberFormat(document.documentElement.lang||'en');
    // Distribution uses the exact same verified Greasy Fork script total as the stats card.
    const greasySubtitle=document.querySelector('#distribution .store.greasy small');
    const projectLabel=document.querySelector('label[for="collab-project"]')?.textContent.trim();
    const scripts=snapshot.metrics.greasy?.scripts;
    if(greasySubtitle&&projectLabel){
      const known=Number.isSafeInteger(scripts)&&scripts>=0;
      greasySubtitle.textContent=projectLabel+' · '+(known?formatter.format(scripts):'—');
      if(known)greasySubtitle.removeAttribute('title');else greasySubtitle.title=unavailable;
    }
    const stale=new Set(Array.isArray(snapshot.stale_sources)?snapshot.stale_sources:[]);
    for(const article of scoped('.store-stat')){
      const sources=new Set([...article.querySelectorAll('[data-stat]')].map(field=>field.dataset.stat.split('.')[0]));
      const dates=[...sources].filter(source=>stale.has(source)).map(source=>new Date(snapshot.source_checked_at?.[source])).filter(date=>Number.isFinite(date.getTime()));
      let note=article.querySelector('.stat-source-stale');
      if(dates.length){
        const date=new Date(Math.min(...dates.map(d=>d.getTime())));
        if(Number.isFinite(date.getTime())){
          if(!note){note=document.createElement('small');note.className='stat-source-stale';note.dir='ltr';article.append(note)}
          note.textContent='◷ '+date.toISOString().slice(0,16).replace('T',' ')+' UTC';
          note.title=unavailable;
          note.setAttribute('aria-label',unavailable+' · '+note.textContent);
        }
      }else if(note)note.remove();
    }
    for(const el of scoped('[data-stat]')){
      const full=el.dataset.stat;
      if(!Object.hasOwn(keys,full))continue;
      const value=snapshot.metrics[full.split('.')[0]]?.[keys[full]];
      const available=Number.isSafeInteger(value)&&value>=0;
      el.dataset.statState=available?'available':'missing';
      el.textContent=available?formatter.format(value):'—';
      if(!available){el.setAttribute('aria-label',unavailable);el.title=unavailable}
      else{el.removeAttribute('aria-label');el.removeAttribute('title')}
      if(available&&(full==='bio.visitors'||full==='analytics.visitors'))el.title='30d';
    }
  };
  async function read(url){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
    try{
      const response=await fetch(url,{credentials:'omit',cache:'no-cache',referrerPolicy:'no-referrer',signal:controller.signal});
      if(response.ok)render(await response.json());
    }catch{/* Keep the most recent verified snapshot available. */}
    finally{clearTimeout(timer)}
  }
  async function refresh(){
    if(loading||document.hidden)return;
    loading=true;
    try{
      // Raw GitHub is independent of the Pages deployment cache; the local copy is fallback.
      await Promise.all([read('/assets/store-stats.json'),read(raw)]);
    }finally{loading=false}
  }
  refresh();
  setInterval(refresh,300000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
})();
