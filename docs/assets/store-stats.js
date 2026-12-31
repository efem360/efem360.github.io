/* Public snapshot only; no analytics, credentials or third-party visitor requests. */
(() => {
  const panel = document.querySelector('.store-statistics');
  if (!panel) return;
  let loading=false;
  const refresh=async()=>{
  if(loading||document.hidden)return;
  loading=true;
  try {
    const response = await fetch('/assets/store-stats.json', {credentials:'omit', cache:'no-cache'});
    if (!response.ok) return;
    const snapshot = await response.json();
    if (!snapshot || typeof snapshot.checked_at !== 'string' || !snapshot.metrics) return;
    const stamp = new Date(snapshot.checked_at);
    if (!Number.isFinite(stamp.getTime())) return;
    const time = document.querySelector('#store-stats-time');
    time.dateTime = stamp.toISOString();
    time.textContent = stamp.toISOString().slice(0,16).replace('T',' ');
    const formatter = new Intl.NumberFormat(document.documentElement.lang || 'en');
    const keys = {'greasy.scripts':'scripts','greasy.installs':'installs','greasy.daily_installs':'daily_installs','firefox.daily_users':'daily_users','firefox.weekly_downloads':'weekly_downloads','edge.active_installs':'active_installs','edge.ratings':'ratings','chrome.downloads':'downloads','chrome.releases':'releases','chrome.release_asset_downloads':'release_asset_downloads','ytmh.stars':'stars','ytmh.forks':'forks','userscripts.stars':'stars','userscripts.forks':'forks','speech.stars':'stars','speech.forks':'forks'};
    for (const el of panel.querySelectorAll('[data-stat]')) {
      const full = el.dataset.stat;
      if (!Object.hasOwn(keys,full)) continue;
      const value = snapshot.metrics[full.split('.')[0]]?.[keys[full]];
      el.textContent = Number.isSafeInteger(value) && value >= 0 ? formatter.format(value) : panel.dataset.unavailable;
    }
  } catch { /* Preserve the last successfully published snapshot and its timestamp. */ }
  finally { loading=false; }
  };
  refresh();
  setInterval(refresh,300000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});
})();
