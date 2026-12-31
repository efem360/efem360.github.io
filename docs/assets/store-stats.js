/* Public snapshot only; no analytics, credentials or third-party visitor requests. */
(async () => {
  const panel = document.querySelector('.store-statistics');
  if (!panel) return;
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
    const keys = {'greasy.scripts':'scripts','greasy.installs':'installs','greasy.daily_installs':'daily_installs','firefox.daily_users':'daily_users','firefox.weekly_downloads':'weekly_downloads','chrome.downloads':'downloads','chrome.releases':'releases','chrome.release_asset_downloads':'release_asset_downloads','ytmh.stars':'stars','ytmh.forks':'forks','userscripts.stars':'stars','userscripts.forks':'forks','speech.stars':'stars','speech.forks':'forks'};
    for (const el of panel.querySelectorAll('[data-stat]')) {
      const full = el.dataset.stat;
      if (!Object.hasOwn(keys,full)) continue;
      const value = snapshot.metrics[full.split('.')[0]]?.[keys[full]];
      if (Number.isSafeInteger(value) && value >= 0) el.textContent = formatter.format(value);
    }
  } catch { /* Keep the localized unavailable labels instead of showing false zeroes. */ }
})();
