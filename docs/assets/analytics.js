/* Privacy-first, basic Google Consent Mode. No Google tag before explicit opt-in. */
(() => {
  "use strict";
  const measurementId = document.currentScript?.dataset.measurementId || "";
  if (!/^G-[A-Z0-9]+$/.test(measurementId)) return;
  const storageKey = "efem360_analytics_choice_v1";
  const disabledKey = "ga-disable-" + measurementId;
  const denied = { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
  const granted = { ...denied, analytics_storage: "granted" };
  const banner = document.getElementById("analytics-consent");
  const prefs = document.getElementById("analytics-preferences");
  const accept = document.getElementById("analytics-accept");
  const reject = document.getElementById("analytics-reject");
  let openedByPreferences = false;
  const closeChoice = () => { banner.hidden = true; prefs.setAttribute("aria-expanded", "false"); };
  const openChoice = (focus) => { banner.hidden = false; prefs.setAttribute("aria-expanded", "true"); openedByPreferences = focus; if (focus) accept.focus(); };
  const restoreFocus = () => { if (openedByPreferences) prefs.focus({ preventScroll: true }); openedByPreferences = false; };
  const canonical = document.querySelector('link[rel="canonical"]')?.href || (location.origin + location.pathname);
  const page = { page_location: canonical, page_referrer: "", page_title: document.title };
  const cookieDomain = location.hostname;
  const routes = new Map([
    ["https://github.com/efem360", "github"],
    ["https://github.com/efem360/YouTube-Master-Hub", "github"],
    ["https://github.com/efem360/Tampermonkey-Scripts", "github"],
    ["https://github.com/efem360/Turkish-Speech-Synthesizer", "github"],
    ["https://github.com/efem360/YouTube-Master-Hub/blob/main/docs/SOURCE-CATALOG.md", "github"],
    ["https://github.com/efem360/YouTube-Master-Hub/blob/main/docs/SOURCE-CATALOG.tr.md", "github"],
    ["https://github.com/efem360/YouTube-Master-Hub/releases", "chrome_developer_package"],
    ["https://github.com/efem360/YouTube-Master-Hub#opera-review", "opera_release_information"],
    ["https://github.com/efem360/YouTube-Master-Hub/blob/main/README.TR.md#opera-review", "opera_release_information"],
    ["https://g.dev/efem360", "google_developer"],
    ["https://tr.linkedin.com/in/kemalkalender", "linkedin"],
    ["https://bio.link/kemalkalender", "bio_link"],
    ["https://greasyfork.org/tr/users/929592-efem360", "greasy_fork"],
    ["https://addons.mozilla.org/addon/youtube-master-hub/", "firefox_addons"],
    ["https://addons.mozilla.org/en-US/firefox/user/20400597/", "mozilla_developer"],
    ["https://microsoftedge.microsoft.com/addons/detail/hbjpapdoflfmkmicdbgepaijghnkeoap", "edge_addons"]
  ]);
  if (!banner || !prefs || !accept || !reject) return;
  prefs.hidden = false;
  let choice = null;
  let loaded = false;
  let pendingTag = null;
  let sentPage = false;
  let configured = false;
  let blockedUntilNextDocument = false;
  try { choice = localStorage.getItem(storageKey); } catch { /* no persistent storage */ }
  if (choice !== "granted" && choice !== "denied") choice = null;
  window[disabledKey] = true;
  function save(value) {
    choice = value;
    try { localStorage.setItem(storageKey, value); } catch { /* choice still applies to this page */ }
  }
  function clearAnalyticsCookies() {
    /* The configured path/domain is fixed to this site; also clear legacy host/path variants. */
    const names = document.cookie.split(";").map(item => item.split("=")[0].trim()).filter(name => /^_ga(?:_|$)/.test(name));
    const paths = new Set(["/", location.pathname.replace(/[^/]*$/, "") || "/"]);
    for (const name of names) for (const path of paths) {
      const base = name + "=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=" + path + "; SameSite=Lax";
      document.cookie = base;
      document.cookie = base + "; Domain=" + cookieDomain;
    }
  }
  function gtag() { window.dataLayer.push(arguments); }
  function sendPageOnce() {
    if (choice !== "granted" || !configured || sentPage) return;
    sentPage = true;
    gtag("event", "page_view", { ...page, send_to: measurementId });
  }
  function startAnalytics() {
    if (choice !== "granted" || blockedUntilNextDocument) return;
    window[disabledKey] = false;
    if (configured) {
      gtag("consent", "update", granted);
      sendPageOnce();
      return;
    }
    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;
    gtag("consent", "default", denied);
    gtag("consent", "update", granted);
    gtag("js", new Date());
    gtag("set", "ads_data_redaction", true);
    gtag("config", measurementId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: cookieDomain,
      cookie_path: "/",
      cookie_expires: 7776000,
      cookie_update: false,
      cookie_flags: "SameSite=Lax;Secure",
      ...page
    });
    configured = true;
    sendPageOnce();
    const script = document.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(measurementId);
    pendingTag = script;
    script.addEventListener("load", () => { if (pendingTag === script) { loaded = true; pendingTag = null; } }, { once: true });
    script.addEventListener("error", () => { if (pendingTag === script) pendingTag = null; }, { once: true });
    document.head.append(script);
  }
  function stopAnalytics() {
    /* Google's documented opt-out is set first; no new tag may load. */
    window[disabledKey] = true;
    if (configured && loaded) gtag("consent", "update", denied);
    if (pendingTag) { pendingTag.remove(); pendingTag = null; }
    if (configured && !loaded) {
      /* Removing an in-flight script may not cancel its network response. Keep this document's
         opt-out active even on reaccept; the next document can safely start from scratch. */
      blockedUntilNextDocument = true;
      window.dataLayer = [];
      configured = false;
      sentPage = false;
    }
    clearAnalyticsCookies();
  }
  accept.addEventListener("click", () => {
    save("granted"); closeChoice(); startAnalytics(); restoreFocus();
  });
  reject.addEventListener("click", () => {
    save("denied"); closeChoice(); stopAnalytics(); restoreFocus();
  });
  prefs.addEventListener("click", () => openChoice(true));
  function applyExternalChoice(value) {
    choice = value === "granted" || value === "denied" ? value : null;
    if (choice === "granted") { closeChoice(); startAnalytics(); }
    else { stopAnalytics(); if (choice === "denied") closeChoice(); else openChoice(false); }
  }
  window.addEventListener("storage", event => {
    if (event.key !== storageKey && event.key !== null) return;
    applyExternalChoice(event.key === null ? null : event.newValue);
  });
  /* A page restored from history may have missed a storage event while frozen. */
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    try { applyExternalChoice(localStorage.getItem(storageKey)); }
    catch { applyExternalChoice(null); }
  });
  document.addEventListener("click", event => {
    if (choice !== "granted" || !configured || !event.isTrusted || event.defaultPrevented || event.button !== 0) return;
    const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
    const platform = anchor && routes.get(anchor.href);
    if (!platform) return;
    gtag("event", "outbound_click", { send_to: measurementId, link_url: anchor.href, platform });
  });
  if (choice === "granted") { closeChoice(); startAnalytics(); }
  else if (choice === "denied") { closeChoice(); stopAnalytics(); }
  else openChoice(false);
})();
