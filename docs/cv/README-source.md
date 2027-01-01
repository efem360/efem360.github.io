# CV reader source configuration

This static reader stores no document files. Keep the user's PDF external. Configure only `sources.json`:

- `tr` and `en`: approved directly accessible HTTPS PDF URLs that return PDF bytes and allow cross-origin requests from this site, or null.
- `catalogEndpoint`: optional approved HTTPS endpoint returning sanitized JSON schema v1: `{schemaVersion:1,cvs:[{language:"tr"|"en",title:"...",url:"..."}],certificates:[]}`. Only one active row per language is accepted. A non-null catalogue supersedes static source values. It is refetched on page load, with no persistent caching, no cookies and no arbitrary file requests. Optional `mediaUrl` with `mediaKind:"pdf"` may be supplied by an approved compatible catalogue.
- `drivePublicApiKey`: optional **public-data API key** specifically restricted to this website's HTTP referrers and Google Drive API. Do not add an OAuth token, secret key, service-account credential, or any private access token. With this key, the reader can convert an approved, publicly shared Google Drive file viewer link to its official Drive API `alt=media` URL; compatibility must be tested after authorization. Without it a usual Drive viewer link is HTML, not a PDF source. Private Google Drive files are not supported.

An ordinary cloud file viewer URL is not the same as a CORS-enabled direct PDF URL. PDF.js renders server-provided document pages in the visitor's browser, on demand, into transient memory Blob URLs. The browser necessarily receives the PDF data; this is not a copy-prevention or access-control mechanism. Never add private PDF material to this repository. No source is provided by default.

Libraries supplied locally: PDF.js (pdfjs-dist 6.5.438, Apache-2.0), StPageFlip 2.0.7 (MIT), qrcode-generator 2.0.4 (MIT). Runtime support assets comprise fonts, CMaps, WASM and color profile data; they are library files, not CV content. Upstream notices are retained in vendor/.
