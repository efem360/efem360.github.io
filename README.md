# efem360 — developer portfolio

Public static developer portfolio: [https://efem360.github.io/](https://efem360.github.io/). The site is available in 21 language versions, with a keyboard-operable locale selector and locally served flag artwork. The languages indicate content localization, not language proficiency or nationality.

## Source layout

All GitHub Pages publishing files are in `docs/`. The published URLs remain unchanged; the `docs/` directory is the publishing source, not part of the public URL.

- `docs/index.html` — English homepage.
- `docs/{tr,ar,es,zh,de,fr,ja,ko,ru,pt-br,hi,bn,id,ur,fa,vi,th,it,pl,km}/index.html` — localized pages; Arabic, Urdu and Persian use RTL.
- `docs/assets/site.css` — shared responsive design.
- `docs/assets/project-*.svg` — original public profile artwork reused from the owner's [profile repository](https://github.com/efem360/efem360).
- `docs/assets/flags/` — local locale flag artwork; source attribution and MIT license included in that folder.
- `docs/robots.txt`, `docs/sitemap.xml`, and `docs/llms.txt` — public discovery files.
- `docs/.nojekyll` — static Pages publishing marker.

Deploy through Settings → Pages → Deploy from a branch, `main`, `/docs`. No server, API, paid service, account form, build dependency or external script is required. External links open the actual published Firefox, Microsoft Edge and Greasy Fork pages, the GitHub Chrome developer package releases, or Opera project release information.

## Local preview

```sh
python3 -m http.server 8080 --directory docs
```

Open `http://127.0.0.1:8080/` and use the language selector. Verify all 21 pages, the correct selected locale flags, RTL layouts, desktop/mobile sizing, project/store links, canonical and reciprocal hreflang links before publishing changes.

## Search visibility

Google and Bing ownership verification metadata is preserved on the English homepage. The public sitemap is [sitemap.xml](https://efem360.github.io/sitemap.xml). Submission and IndexNow acknowledgement do not guarantee indexing. The public IndexNow ownership file is not a private API credential; submit only genuinely new or changed canonical URLs, not unchanged pages after a source-folder migration.

### AI-assisted search and official guidance

The existing public `robots.txt` allows crawlers under the wildcard rule, and the site provides visible, semantic multilingual HTML, canonical URLs and a sitemap. The optional human-readable `llms.txt` is informational only. These are discoverability measures, not a guarantee of crawling, citation, ranking or model training.

- [OpenAI crawler guidance](https://developers.openai.com/api/docs/bots): OAI-SearchBot is for ChatGPT search; GPTBot is a separate model-training preference.
- [Anthropic crawler guidance](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler): Claude-SearchBot supports search; ClaudeBot and Claude-User have distinct functions.
- [Google AI Search optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide): ordinary search quality and indexability practices apply; there is no special AI-only file requirement.
- [DeepSeek Web Tools documentation](https://api-docs.deepseek.com/guides/web_tools/): describes web search and URL reading, not a separate website-owner submission mechanism.

The site and its source artwork use the repository license except where separate attribution/licensing is included (e.g. the flag artwork).
