# efem360 — developer portfolio

Public static developer portfolio: [https://efem360.github.io/](https://efem360.github.io/). The site is available in 60 language versions, with separate keyboard-searchable language and country selectors and locally served flag artwork. The languages indicate content localization, not language proficiency or nationality.

## Country and language navigation

The country menu includes the 193 [United Nations Member States](https://www.un.org/about-us/member-states) and two [non-member observer States](https://www.un.org/en/about-us/non-member-states), represented by 195 locally hosted flag images. It routes only to the existing 60 canonical language pages; country choices are not additional SEO pages and do not imply the visitor's identity or the developer's nationality. Countries lacking an exact supported localization display an explicit fallback-language label. The mapping uses supported official or common languages and refers to [Unicode CLDR territory language data](https://www.unicode.org/cldr/charts/50/supplemental/territory_language_information.html).

Both selectors support keyboard search by native and English names, language aliases, result counts and normal link navigation. Country names are localized using the browser's built-in Internationalization API. No geolocation, automatic redirection, country preference storage or new tracking event is used. The unlocalized homepage remains English.

## Source layout

All GitHub Pages publishing files are in `docs/`. The published URLs remain unchanged; the `docs/` directory is the publishing source, not part of the public URL.

- `docs/index.html` — English homepage.
- `docs/{tr,ar,es,zh,de,fr,ja,ko,ru,pt-br,hi,bn,id,ur,fa,vi,th,it,pl,km,nl,sv,nb,da,fi,cs,sk,hu,ro,bg,el,uk,he,ms,fil,sw,az,uz,sr,ta,te,mr,gu,pa,ne,my,si,kk,am,ka,hy,lo,et,lv,lt,sl,hr,sq,mn}/index.html` — localized pages; Arabic, Urdu, Persian and Hebrew use RTL.
- `docs/assets/site.css` — shared responsive design.
- `docs/assets/countries.js` — local country route mapping and keyboard-searchable language/country chooser.
- `docs/assets/project-*.svg` — original public profile artwork reused from the owner's [profile repository](https://github.com/efem360/efem360).
- `docs/assets/flags/` — local locale flag artwork; source attribution and MIT license included in that folder.
- `docs/robots.txt`, `docs/sitemap.xml`, and `docs/llms.txt` — public discovery files.
- `docs/.nojekyll` — static Pages publishing marker.

Deploy through Settings → Pages → Deploy from a branch, `main`, `/docs`. The static site functions without a server, paid service, account form, build dependency or third-party script. Optional Google Analytics loads only after visitor consent. External links open the actual published Firefox, Microsoft Edge and Greasy Fork pages, the GitHub Chrome developer package releases, or Opera project release information.

## Local preview

```sh
python3 -m http.server 8080 --directory docs
```

Open `http://127.0.0.1:8080/` and use the language selector. Verify all 60 pages, all 195 country routes and flags, the correct selected locale flags, RTL layouts, desktop/mobile sizing, project/store links, canonical and reciprocal hreflang links before publishing changes.

## Optional visitor analytics

The site uses Google's [basic consent mode](https://developers.google.com/tag-platform/security/guides/consent?consentmode=basic). A localized choice is shown before any Google analytics tag loads; accepting and rejecting are equally available. The choice is saved locally, and the footer's preferences control allows withdrawal. Withdrawal disables the measurement ID and expires this site's `_ga` cookies.

Only after consent, the site loads the standard Google tag, sends one canonical `page_view` per document and an `outbound_click` event for the fixed public developer/store URLs. The latter includes a fixed platform label and an allowlisted URL, not arbitrary link data. No custom user ID, user-provided data, email/telephone tracking, advertising personalization, Google Signals or automatic enhanced measurement is used. GA's normal analytics cookies are enabled only after consent; aggregate reports are not a guarantee of anonymity. Canonical page URLs omit query strings and fragments. The property is configured without enhanced measurement, advertising features, or detailed location/device collection to avoid unnecessary collection and duplicate events.

Review the [Google tag privacy configuration](https://developers.google.com/tag-platform/security/guides/privacy), [pageview configuration](https://developers.google.com/analytics/devguides/collection/ga4/views), and [Google privacy information](https://policies.google.com/technologies/partner-sites) when updating this implementation. This is not a legal compliance certification.

## Search visibility

Google and Bing ownership verification metadata is preserved on the English homepage. The public sitemap is [sitemap.xml](https://efem360.github.io/sitemap.xml). Submission and IndexNow acknowledgement do not guarantee indexing. The public IndexNow ownership file is not a private API credential; submit only genuinely new or changed canonical URLs, not unchanged pages after a source-folder migration.

### AI-assisted search and official guidance

The existing public `robots.txt` allows crawlers under the wildcard rule, and the site provides visible, semantic multilingual HTML, canonical URLs and a sitemap. The optional human-readable `llms.txt` is informational only. These are discoverability measures, not a guarantee of crawling, citation, ranking or model training.

- [OpenAI crawler guidance](https://developers.openai.com/api/docs/bots): OAI-SearchBot is for ChatGPT search; GPTBot is a separate model-training preference.
- [Anthropic crawler guidance](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler): Claude-SearchBot supports search; ClaudeBot and Claude-User have distinct functions.
- [Google AI Search optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide): ordinary search quality and indexability practices apply; there is no special AI-only file requirement.
- [DeepSeek Web Tools documentation](https://api-docs.deepseek.com/guides/web_tools/): describes web search and URL reading, not a separate website-owner submission mechanism.

The site and its source artwork use the repository license except where separate attribution/licensing is included (e.g. the flag artwork).
