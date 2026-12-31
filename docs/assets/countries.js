/* Country selection is explicit navigation, not geolocation, analytics, or a nationality setting. */
(() => {
  "use strict";
  const country = document.getElementById("country-selection");
  const language = document.getElementById("language-selection");
  const search = document.getElementById("country-search");
  const list = document.getElementById("country-results");
  const status = document.getElementById("country-status");
  const languageSearch = document.getElementById("language-search");
  const languageStatus = document.getElementById("language-status");
  const languageResults = document.getElementById("language-results");
  if (!country || !language || !search || !list || !status || !languageSearch || !languageStatus || !languageResults) return;
  const data = [{"code":"AF","english":"Afghanistan","target":"fa","native":"fa-AF","fallback":true},{"code":"AL","english":"Albania","target":"sq","native":"sq","fallback":false},{"code":"DZ","english":"Algeria","target":"ar","native":"ar","fallback":false},{"code":"AD","english":"Andorra","target":"es","native":"ca","fallback":true},{"code":"AO","english":"Angola","target":"pt-BR","native":"pt","fallback":true},{"code":"AG","english":"Antigua and Barbuda","target":"en","native":"en","fallback":false},{"code":"AR","english":"Argentina","target":"es","native":"es","fallback":false},{"code":"AM","english":"Armenia","target":"hy","native":"hy","fallback":false},{"code":"AU","english":"Australia","target":"en","native":"en","fallback":false},{"code":"AT","english":"Austria","target":"de","native":"de","fallback":false},{"code":"AZ","english":"Azerbaijan","target":"az","native":"az","fallback":false},{"code":"BS","english":"Bahamas","target":"en","native":"en","fallback":false},{"code":"BH","english":"Bahrain","target":"ar","native":"ar","fallback":false},{"code":"BD","english":"Bangladesh","target":"bn","native":"bn","fallback":false},{"code":"BB","english":"Barbados","target":"en","native":"en","fallback":false},{"code":"BY","english":"Belarus","target":"ru","native":"ru","fallback":false},{"code":"BE","english":"Belgium","target":"fr","native":"fr","fallback":false},{"code":"BZ","english":"Belize","target":"en","native":"en","fallback":false},{"code":"BJ","english":"Benin","target":"fr","native":"fr","fallback":false},{"code":"BT","english":"Bhutan","target":"en","native":"dz","fallback":true},{"code":"BO","english":"Bolivia","target":"es","native":"es","fallback":false},{"code":"BA","english":"Bosnia and Herzegovina","target":"hr","native":"hr","fallback":false},{"code":"BW","english":"Botswana","target":"en","native":"en","fallback":false},{"code":"BR","english":"Brazil","target":"pt-BR","native":"pt-BR","fallback":false},{"code":"BN","english":"Brunei","target":"ms","native":"ms","fallback":false},{"code":"BG","english":"Bulgaria","target":"bg","native":"bg","fallback":false},{"code":"BF","english":"Burkina Faso","target":"fr","native":"mos","fallback":true},{"code":"BI","english":"Burundi","target":"fr","native":"fr","fallback":false},{"code":"CV","english":"Cabo Verde","target":"pt-BR","native":"pt","fallback":true},{"code":"KH","english":"Cambodia","target":"km","native":"km","fallback":false},{"code":"CM","english":"Cameroon","target":"fr","native":"fr","fallback":false},{"code":"CA","english":"Canada","target":"en","native":"en","fallback":false},{"code":"CF","english":"Central African Republic","target":"fr","native":"fr","fallback":false},{"code":"TD","english":"Chad","target":"fr","native":"fr","fallback":false},{"code":"CL","english":"Chile","target":"es","native":"es","fallback":false},{"code":"CN","english":"China","target":"zh-Hans","native":"zh-Hans","fallback":false},{"code":"CO","english":"Colombia","target":"es","native":"es","fallback":false},{"code":"KM","english":"Comoros","target":"ar","native":"ar","fallback":false},{"code":"CR","english":"Costa Rica","target":"es","native":"es","fallback":false},{"code":"HR","english":"Croatia","target":"hr","native":"hr","fallback":false},{"code":"CU","english":"Cuba","target":"es","native":"es","fallback":false},{"code":"CY","english":"Cyprus","target":"el","native":"el","fallback":false},{"code":"CZ","english":"Czechia","target":"cs","native":"cs","fallback":false},{"code":"CI","english":"Côte d’Ivoire","target":"fr","native":"fr","fallback":false},{"code":"CD","english":"Democratic Republic of the Congo","target":"fr","native":"fr","fallback":false},{"code":"DK","english":"Denmark","target":"da","native":"da","fallback":false},{"code":"DJ","english":"Djibouti","target":"ar","native":"ar","fallback":false},{"code":"DM","english":"Dominica","target":"en","native":"en","fallback":false},{"code":"DO","english":"Dominican Republic","target":"es","native":"es","fallback":false},{"code":"EC","english":"Ecuador","target":"es","native":"es","fallback":false},{"code":"EG","english":"Egypt","target":"ar","native":"ar","fallback":false},{"code":"SV","english":"El Salvador","target":"es","native":"es","fallback":false},{"code":"GQ","english":"Equatorial Guinea","target":"es","native":"es","fallback":false},{"code":"ER","english":"Eritrea","target":"ar","native":"ti","fallback":true},{"code":"EE","english":"Estonia","target":"et","native":"et","fallback":false},{"code":"SZ","english":"Eswatini","target":"en","native":"en","fallback":false},{"code":"ET","english":"Ethiopia","target":"am","native":"am","fallback":false},{"code":"FJ","english":"Fiji","target":"en","native":"en","fallback":false},{"code":"FI","english":"Finland","target":"fi","native":"fi","fallback":false},{"code":"FR","english":"France","target":"fr","native":"fr","fallback":false},{"code":"GA","english":"Gabon","target":"fr","native":"fr","fallback":false},{"code":"GM","english":"Gambia","target":"en","native":"en","fallback":false},{"code":"GE","english":"Georgia","target":"ka","native":"ka","fallback":false},{"code":"DE","english":"Germany","target":"de","native":"de","fallback":false},{"code":"GH","english":"Ghana","target":"en","native":"en","fallback":false},{"code":"GR","english":"Greece","target":"el","native":"el","fallback":false},{"code":"GD","english":"Grenada","target":"en","native":"en","fallback":false},{"code":"GT","english":"Guatemala","target":"es","native":"es","fallback":false},{"code":"GN","english":"Guinea","target":"fr","native":"fr","fallback":false},{"code":"GW","english":"Guinea-Bissau","target":"pt-BR","native":"pt","fallback":true},{"code":"GY","english":"Guyana","target":"en","native":"en","fallback":false},{"code":"HT","english":"Haiti","target":"fr","native":"ht","fallback":true},{"code":"VA","english":"Holy See","target":"it","native":"it","fallback":false},{"code":"HN","english":"Honduras","target":"es","native":"es","fallback":false},{"code":"HU","english":"Hungary","target":"hu","native":"hu","fallback":false},{"code":"IS","english":"Iceland","target":"en","native":"is","fallback":true},{"code":"IN","english":"India","target":"hi","native":"hi","fallback":false},{"code":"ID","english":"Indonesia","target":"id","native":"id","fallback":false},{"code":"IR","english":"Iran","target":"fa","native":"fa","fallback":false},{"code":"IQ","english":"Iraq","target":"ar","native":"ar","fallback":false},{"code":"IE","english":"Ireland","target":"en","native":"en","fallback":false},{"code":"IL","english":"Israel","target":"he","native":"he","fallback":false},{"code":"IT","english":"Italy","target":"it","native":"it","fallback":false},{"code":"JM","english":"Jamaica","target":"en","native":"en","fallback":false},{"code":"JP","english":"Japan","target":"ja","native":"ja","fallback":false},{"code":"JO","english":"Jordan","target":"ar","native":"ar","fallback":false},{"code":"KZ","english":"Kazakhstan","target":"kk","native":"kk","fallback":false},{"code":"KE","english":"Kenya","target":"sw","native":"sw","fallback":false},{"code":"KI","english":"Kiribati","target":"en","native":"en","fallback":false},{"code":"KW","english":"Kuwait","target":"ar","native":"ar","fallback":false},{"code":"KG","english":"Kyrgyzstan","target":"ru","native":"ky","fallback":true},{"code":"LA","english":"Laos","target":"lo","native":"lo","fallback":false},{"code":"LV","english":"Latvia","target":"lv","native":"lv","fallback":false},{"code":"LB","english":"Lebanon","target":"ar","native":"ar","fallback":false},{"code":"LS","english":"Lesotho","target":"en","native":"en","fallback":false},{"code":"LR","english":"Liberia","target":"en","native":"en","fallback":false},{"code":"LY","english":"Libya","target":"ar","native":"ar","fallback":false},{"code":"LI","english":"Liechtenstein","target":"de","native":"de","fallback":false},{"code":"LT","english":"Lithuania","target":"lt","native":"lt","fallback":false},{"code":"LU","english":"Luxembourg","target":"fr","native":"fr","fallback":false},{"code":"MG","english":"Madagascar","target":"fr","native":"fr","fallback":false},{"code":"MW","english":"Malawi","target":"en","native":"en","fallback":false},{"code":"MY","english":"Malaysia","target":"ms","native":"ms","fallback":false},{"code":"MV","english":"Maldives","target":"en","native":"dv","fallback":true},{"code":"ML","english":"Mali","target":"fr","native":"bm","fallback":true},{"code":"MT","english":"Malta","target":"en","native":"en","fallback":false},{"code":"MH","english":"Marshall Islands","target":"en","native":"en","fallback":false},{"code":"MR","english":"Mauritania","target":"ar","native":"ar","fallback":false},{"code":"MU","english":"Mauritius","target":"fr","native":"mfe","fallback":true},{"code":"MX","english":"Mexico","target":"es","native":"es","fallback":false},{"code":"FM","english":"Micronesia","target":"en","native":"en","fallback":false},{"code":"MD","english":"Moldova","target":"ro","native":"ro","fallback":false},{"code":"MC","english":"Monaco","target":"fr","native":"fr","fallback":false},{"code":"MN","english":"Mongolia","target":"mn","native":"mn","fallback":false},{"code":"ME","english":"Montenegro","target":"sr-Latn","native":"cnr","fallback":true},{"code":"MA","english":"Morocco","target":"ar","native":"ar","fallback":false},{"code":"MZ","english":"Mozambique","target":"pt-BR","native":"pt","fallback":true},{"code":"MM","english":"Myanmar","target":"my","native":"my","fallback":false},{"code":"NA","english":"Namibia","target":"en","native":"en","fallback":false},{"code":"NR","english":"Nauru","target":"en","native":"en","fallback":false},{"code":"NP","english":"Nepal","target":"ne","native":"ne","fallback":false},{"code":"NL","english":"Netherlands","target":"nl","native":"nl","fallback":false},{"code":"NZ","english":"New Zealand","target":"en","native":"en","fallback":false},{"code":"NI","english":"Nicaragua","target":"es","native":"es","fallback":false},{"code":"NE","english":"Niger","target":"fr","native":"ha","fallback":true},{"code":"NG","english":"Nigeria","target":"en","native":"en","fallback":false},{"code":"KP","english":"North Korea","target":"ko","native":"ko","fallback":false},{"code":"MK","english":"North Macedonia","target":"sq","native":"mk","fallback":true},{"code":"NO","english":"Norway","target":"nb","native":"nb","fallback":false},{"code":"OM","english":"Oman","target":"ar","native":"ar","fallback":false},{"code":"PK","english":"Pakistan","target":"ur","native":"ur","fallback":false},{"code":"PW","english":"Palau","target":"en","native":"en","fallback":false},{"code":"PA","english":"Panama","target":"es","native":"es","fallback":false},{"code":"PG","english":"Papua New Guinea","target":"en","native":"en","fallback":false},{"code":"PY","english":"Paraguay","target":"es","native":"es","fallback":false},{"code":"PE","english":"Peru","target":"es","native":"es","fallback":false},{"code":"PH","english":"Philippines","target":"fil","native":"fil","fallback":false},{"code":"PL","english":"Poland","target":"pl","native":"pl","fallback":false},{"code":"PT","english":"Portugal","target":"pt-BR","native":"pt-PT","fallback":true},{"code":"QA","english":"Qatar","target":"ar","native":"ar","fallback":false},{"code":"CG","english":"Republic of the Congo","target":"fr","native":"fr","fallback":false},{"code":"RO","english":"Romania","target":"ro","native":"ro","fallback":false},{"code":"RU","english":"Russia","target":"ru","native":"ru","fallback":false},{"code":"RW","english":"Rwanda","target":"sw","native":"rw","fallback":true},{"code":"KN","english":"Saint Kitts and Nevis","target":"en","native":"en","fallback":false},{"code":"LC","english":"Saint Lucia","target":"en","native":"en","fallback":false},{"code":"VC","english":"Saint Vincent and the Grenadines","target":"en","native":"en","fallback":false},{"code":"WS","english":"Samoa","target":"en","native":"en","fallback":false},{"code":"SM","english":"San Marino","target":"it","native":"it","fallback":false},{"code":"ST","english":"Sao Tome and Principe","target":"pt-BR","native":"pt","fallback":true},{"code":"SA","english":"Saudi Arabia","target":"ar","native":"ar","fallback":false},{"code":"SN","english":"Senegal","target":"fr","native":"fr","fallback":false},{"code":"RS","english":"Serbia","target":"sr-Latn","native":"sr-Cyrl","fallback":true},{"code":"SC","english":"Seychelles","target":"fr","native":"fr","fallback":false},{"code":"SL","english":"Sierra Leone","target":"en","native":"en","fallback":false},{"code":"SG","english":"Singapore","target":"en","native":"en","fallback":false},{"code":"SK","english":"Slovakia","target":"sk","native":"sk","fallback":false},{"code":"SI","english":"Slovenia","target":"sl","native":"sl","fallback":false},{"code":"SB","english":"Solomon Islands","target":"en","native":"en","fallback":false},{"code":"SO","english":"Somalia","target":"ar","native":"so","fallback":true},{"code":"ZA","english":"South Africa","target":"en","native":"en","fallback":false},{"code":"KR","english":"South Korea","target":"ko","native":"ko","fallback":false},{"code":"SS","english":"South Sudan","target":"en","native":"en","fallback":false},{"code":"ES","english":"Spain","target":"es","native":"es","fallback":false},{"code":"LK","english":"Sri Lanka","target":"si","native":"si","fallback":false},{"code":"PS","english":"State of Palestine","target":"ar","native":"ar","fallback":false},{"code":"SD","english":"Sudan","target":"ar","native":"ar","fallback":false},{"code":"SR","english":"Suriname","target":"nl","native":"nl","fallback":false},{"code":"SE","english":"Sweden","target":"sv","native":"sv","fallback":false},{"code":"CH","english":"Switzerland","target":"de","native":"de","fallback":false},{"code":"SY","english":"Syria","target":"ar","native":"ar","fallback":false},{"code":"TJ","english":"Tajikistan","target":"ru","native":"tg","fallback":true},{"code":"TZ","english":"Tanzania","target":"sw","native":"sw","fallback":false},{"code":"TH","english":"Thailand","target":"th","native":"th","fallback":false},{"code":"TL","english":"Timor-Leste","target":"pt-BR","native":"tet","fallback":true},{"code":"TG","english":"Togo","target":"fr","native":"fr","fallback":false},{"code":"TO","english":"Tonga","target":"en","native":"en","fallback":false},{"code":"TT","english":"Trinidad and Tobago","target":"en","native":"en","fallback":false},{"code":"TN","english":"Tunisia","target":"ar","native":"ar","fallback":false},{"code":"TM","english":"Turkmenistan","target":"ru","native":"tk","fallback":true},{"code":"TV","english":"Tuvalu","target":"en","native":"en","fallback":false},{"code":"TR","english":"Türkiye","target":"tr","native":"tr","fallback":false},{"code":"UG","english":"Uganda","target":"en","native":"en","fallback":false},{"code":"UA","english":"Ukraine","target":"uk","native":"uk","fallback":false},{"code":"AE","english":"United Arab Emirates","target":"ar","native":"ar","fallback":false},{"code":"GB","english":"United Kingdom","target":"en","native":"en","fallback":false},{"code":"US","english":"United States","target":"en","native":"en","fallback":false},{"code":"UY","english":"Uruguay","target":"es","native":"es","fallback":false},{"code":"UZ","english":"Uzbekistan","target":"uz","native":"uz","fallback":false},{"code":"VU","english":"Vanuatu","target":"en","native":"en","fallback":false},{"code":"VE","english":"Venezuela","target":"es","native":"es","fallback":false},{"code":"VN","english":"Vietnam","target":"vi","native":"vi","fallback":false},{"code":"YE","english":"Yemen","target":"ar","native":"ar","fallback":false},{"code":"ZM","english":"Zambia","target":"en","native":"en","fallback":false},{"code":"ZW","english":"Zimbabwe","target":"en","native":"en","fallback":false}];
  if (!Array.isArray(data) || data.length !== 195) return;
  const locales = new Map(Array.from(language.querySelectorAll("a[hreflang]"), a => [
    a.hreflang, { url: a.getAttribute("href"), label: a.querySelector("[dir=auto]")?.textContent || a.textContent.trim(), anchor: a }
  ]));
  if (locales.size !== 60) return;
  country.hidden = false;
  language.querySelector(".language-search-controls").hidden = false;
  const lang = document.documentElement.lang || "en";
  function displayNames(locale) {
    try { return new Intl.DisplayNames([locale, "en"], { type: "region", fallback: "none" }); }
    catch { try { return new Intl.DisplayNames(["en"], { type: "region" }); } catch { return null; } }
  }
  const localNames = displayNames(lang);
  const aliases = new Map();
  function nameFor(code, nativeLocale, english) {
    if (!nativeLocale) return english;
    if (!aliases.has(nativeLocale)) aliases.set(nativeLocale, displayNames(nativeLocale));
    try { return aliases.get(nativeLocale)?.of(code) || english; } catch { return english; }
  }
  function comparable(value) {
    return String(value ?? "").normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase().trim();
  }
  function languageNames(locale) {
    try { return new Intl.DisplayNames([locale, "en"], { type: "language", fallback: "none" }); }
    catch { return null; }
  }
  const localLanguageNames = languageNames(lang);
  const englishLanguageNames = languageNames("en");
  const languageAliases = { "zh-Hans":"Chinese Mandarin Simplified Chinese", "pt-BR":"Brazilian Portuguese Portuguese", "nb":"Norwegian Bokmål Norwegian", "sr-Latn":"Serbian Latin", "pa-Guru":"Punjabi Gurmukhi Panjabi", "fa":"Farsi Persian", "my":"Burmese Myanmar", "km":"Khmer Cambodian", "fil":"Filipino Tagalog", "sw":"Swahili Kiswahili" };
  for (const [code, item] of locales) {
    let local, english;
    try { local = localLanguageNames?.of(code); english = englishLanguageNames?.of(code); } catch { /* native label remains */ }
    item.searchKey = comparable([code, item.label, local, english, languageAliases[code]].join(" "));
  }
  let rows = null;
  const commonAliases = {
    TR: "Turkey Türkiye", GB: "UK Great Britain Britain United Kingdom", US: "USA United States of America",
    CI: "Ivory Coast", CV: "Cape Verde", CZ: "Czech Republic", MM: "Burma", SZ: "Swaziland",
    TL: "East Timor", PS: "Palestine", VA: "Vatican Holy See", KR: "South Korea", KP: "North Korea",
    CD: "DRC Democratic Republic of the Congo Congo Kinshasa", CG: "Congo Brazzaville",
    MK: "Macedonia", BO: "Bolivia", LA: "Laos", TZ: "Tanzania", IR: "Iran", SY: "Syria", RU: "Russia"
  };
  function ensureRows() {
    if (rows) return rows;
    rows = data.map(item => {
      const destination = locales.get(item.target);
      if (!destination || !/^[A-Z]{2}$/.test(item.code)) throw new Error("Country route missing");
      let localized;
      try { localized = localNames?.of(item.code); } catch { /* use English source */ }
      const name = localized || item.english;
      const nativeName = nameFor(item.code, item.native, item.english);
      return { ...item, destination, name, nativeName,
        searchKey: comparable([name, item.english, nativeName, item.code, commonAliases[item.code], destination.searchKey].join(" ")) };
    });
    let collator;
    try { collator = new Intl.Collator(lang); } catch { collator = new Intl.Collator("en"); }
    rows.sort((a,b) => collator.compare(a.name,b.name));
    return rows;
  }
  function makeRow(row) {
    const item = document.createElement("li");
    const anchor = document.createElement("a");
    anchor.href = row.destination.url;
    anchor.className = "country-choice";
    anchor.dataset.countryCode = row.code;
    anchor.dataset.language = row.target;
    anchor.title = [row.name, row.english, row.nativeName].filter((v,i,a)=>a.indexOf(v)===i).join(" · ");
    const flag = document.createElement("img");
    flag.className = "country-flag";
    flag.src = "/assets/flags/" + row.code.toLowerCase() + ".svg";
    flag.width = 28; flag.height = 21; flag.alt = ""; flag.loading = "lazy"; flag.decoding = "async";
    const text = document.createElement("span");text.className = "country-name";
    const name = document.createElement("span");name.dir = "auto";name.textContent = row.name;
    const target = document.createElement("small");target.dir = "auto";
    const label = row.fallback ? country.dataset.fallbackLabel : country.dataset.targetLabel;
    target.textContent = (label ? label + ": " : "") + row.destination.label;
    text.append(name,target);anchor.append(flag,text);item.append(anchor);
    return item;
  }
  function render() {
    const available = ensureRows();
    const query = comparable(search.value);
    const terms = query.split(/\s+/).filter(Boolean);
    const iso = /^[a-z]{2}$/.test(query) ? available.find(row => row.code.toLowerCase() === query) : null;
    const matches = iso ? available.filter(row => row.code === iso.code || row.target.toLowerCase() === query) : available.filter(row => terms.every(term => row.searchKey.includes(term)));
    const fragment = document.createDocumentFragment();
    for (const row of matches) fragment.append(makeRow(row));
    list.replaceChildren(fragment);
    status.dir = matches.length ? "ltr" : "auto";
    status.textContent = matches.length ? matches.length + " / " + rows.length : country.dataset.emptyLabel;
    list.scrollTop = 0;
  }
  function filterLanguages() {
    const query = comparable(languageSearch.value);
    const terms = query.split(/\s+/).filter(Boolean);
    const exact = locales.get(query) || Array.from(locales.entries()).find(([code])=>code.toLowerCase()===query)?.[1];
    let shown = 0;
    for (const item of locales.values()) {
      const matches = exact ? item === exact : terms.every(term => item.searchKey.includes(term));
      item.anchor.hidden = !matches; if (matches) shown++;
    }
    languageStatus.dir = shown ? "ltr" : "auto";
    languageStatus.textContent = shown ? shown + " / " + locales.size : language.dataset.emptyLabel;
    languageResults.scrollTop = 0;
  }
  function keyboardList(input, root, container) {
    root.addEventListener("keydown", event => {
      const visible = Array.from(container.querySelectorAll("a[href]")).filter(a => !a.hidden);
      if (event.key === "Escape") { root.open = false; root.querySelector("summary")?.focus(); event.preventDefault(); return; }
      if (!visible.length) return;
      const index = visible.indexOf(event.target);
      if (event.target === input && event.key === "Enter") {
        if (visible.length === 1) visible[0].click(); else visible[0].focus();
        event.preventDefault(); return;
      }
      let next = -1;
      if (event.key === "ArrowDown") next = index < 0 ? 0 : Math.min(index+1,visible.length-1);
      else if (event.key === "ArrowUp") next = index < 0 ? visible.length-1 : Math.max(index-1,0);
      else if (index >= 0 && event.key === "Home") next = 0;
      else if (index >= 0 && event.key === "End") next = visible.length-1;
      if (next >= 0) { visible[next].focus(); event.preventDefault(); }
    });
  }
  keyboardList(search,country,list);
  keyboardList(languageSearch,language,languageResults);
  languageSearch.addEventListener("input",filterLanguages);
  filterLanguages();
  let rendered = false;
  country.addEventListener("toggle", () => {
    if (!country.open) return;
    language.open = false;
    if (!rendered) { render(); rendered = true; }
    search.focus({ preventScroll: true });
  });
  language.addEventListener("toggle", () => { if (language.open) { country.open = false; languageSearch.focus({preventScroll:true}); } });
  search.addEventListener("input", render);
  document.addEventListener("click", event => {
    if (country.open && !country.contains(event.target) && !language.contains(event.target)) country.open = false;
    if (language.open && !country.contains(event.target) && !language.contains(event.target)) language.open = false;
  });
})();
