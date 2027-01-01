/* Public, credential-free GitHub repository snapshot; not a Google Analytics request. */
(() => {
  const panel=document.querySelector('.store-statistics');
  if(!panel)return;
  // Unavailable is not zero. Normalize placeholders even before the first fetch.
  for(const missing of panel.querySelectorAll('[data-stat-state="missing"],.stat-unavailable')){
    missing.textContent='—';missing.setAttribute('aria-label',panel.dataset.unavailable);missing.title=panel.dataset.unavailable;
  }
  const keys={'greasy.scripts':'scripts','greasy.installs':'installs','greasy.daily_installs':'daily_installs','firefox.daily_users':'daily_users','firefox.weekly_downloads':'weekly_downloads','edge.active_installs':'active_installs','edge.ratings':'ratings','chrome.downloads':'downloads','chrome.releases':'releases','chrome.release_asset_downloads':'release_asset_downloads','ytmh.stars':'stars','ytmh.forks':'forks','userscripts.stars':'stars','userscripts.forks':'forks','ytmh_traffic.views':'views','userscripts_releases.releases':'releases','userscripts_releases.release_asset_downloads':'release_asset_downloads','userscripts_traffic.views':'views','gmh.stars':'stars','gmh.forks':'forks','gmh_releases.releases':'releases','gmh_releases.release_asset_downloads':'release_asset_downloads','gmh_traffic.views':'views','gmh_firefox.daily_users':'daily_users','gmh_firefox.weekly_downloads':'weekly_downloads','gmh_edge.active_installs':'active_installs','gmh_edge.ratings':'ratings','gmh_chrome.downloads':'downloads','bio.visitors':'visitors','analytics.visitors':'visitors'};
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
    const stale=new Set(Array.isArray(snapshot.stale_sources)?snapshot.stale_sources:[]);
    for(const article of panel.querySelectorAll('.store-stat')){
      const sources=new Set([...article.querySelectorAll('[data-stat]')].map(field=>field.dataset.stat.split('.')[0]));
      const dates=[...sources].filter(source=>stale.has(source)).map(source=>new Date(snapshot.source_checked_at?.[source])).filter(date=>Number.isFinite(date.getTime()));
      let note=article.querySelector('.stat-source-stale');
      if(dates.length){
        const date=new Date(Math.min(...dates.map(d=>d.getTime())));
        if(Number.isFinite(date.getTime())){
          if(!note){note=document.createElement('small');note.className='stat-source-stale';note.dir='ltr';article.append(note)}
          note.textContent='◷ '+date.toISOString().slice(0,16).replace('T',' ')+' UTC';
          note.title=panel.dataset.unavailable;
          note.setAttribute('aria-label',panel.dataset.unavailable+' · '+note.textContent);
        }
      }else if(note)note.remove();
    }
    for(const el of panel.querySelectorAll('[data-stat]')){
      const full=el.dataset.stat;
      if(!Object.hasOwn(keys,full))continue;
      const value=snapshot.metrics[full.split('.')[0]]?.[keys[full]];
      const available=Number.isSafeInteger(value)&&value>=0;
      el.dataset.statState=available?'available':'missing';
      el.textContent=available?formatter.format(value):'—';
      if(!available){el.setAttribute('aria-label',panel.dataset.unavailable);el.title=panel.dataset.unavailable}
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
