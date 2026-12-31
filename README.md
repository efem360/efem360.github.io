# efem360 — developer portfolio

Static trilingual portfolio intended for [GitHub Pages](https://efem360.github.io/). English: `index.html`; Turkish: `tr/index.html`; Arabic (RTL): `ar/index.html`. All presentation assets and CSS are local. No analytics, account form, API, build dependency or external script is required.

## Files
- `assets/site.css` — shared responsive design.
- `assets/project-*.svg` and `assets/lang-*.svg` — original public profile assets reused from the owner's [profile repository](https://github.com/efem360/efem360).
- `robots.txt`, `sitemap.xml`, canonical/alternate links, and ProfilePage/Person JSON-LD — public discoverability metadata; these do not guarantee indexing.

Deploy through repository Settings → Pages → Deploy from branch, `main`, `/ (root)`. HTTPS is the expected GitHub Pages address. The site has no server, credentials, paid services or tracking scripts. External links go directly to public developer profiles, the actual published Firefox, Microsoft Edge, or Greasy Fork pages, or the Opera project release information. The Opera store is not represented as installable unless verified.

## Local preview

```sh
python3 -m http.server 8080
```

Open `http://127.0.0.1:8080/`, `http://127.0.0.1:8080/tr/`, and `http://127.0.0.1:8080/ar/`. Review browser links, responsive layouts and all three languages before updating the site.

## Search visibility

Submit `https://efem360.github.io/sitemap.xml` through Google Search Console after confirming ownership by one of Google's supported verification methods. Sitemap submission is not a guarantee of indexing. The root public IndexNow verification file `d1f70c628a3d4807bf13ac0d52d249d6.txt` is an ownership proof, not a private API credential; submit only genuinely new or changed public URLs via the official IndexNow endpoint. Do not repeatedly submit unchanged pages. Keep the trilingual canonical and hreflang links consistent.
