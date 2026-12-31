# Public statistics snapshot
The portfolio fetches its own static `/assets/store-stats.json` only. It never calls external statistics services from visitors' browsers, requires no credentials, and does not use private account analytics.

To refresh, run from the repository root:
```sh
python3 .github/scripts/update-store-stats.py > /tmp/efem360-store-stats.json
python3 -m json.tool /tmp/efem360-store-stats.json
# Review the snapshot and copy it to docs/assets/store-stats.json, then commit normally.
```
Only verified nonnegative integer fields are used; a missing/malformed/unavailable source is `null`, never a fabricated zero. The timestamp is the UTC check time, not a real-time or last-install timestamp. Refresh periodically (e.g. once weekly); no need for visitor polling or repeated indexing requests.

Sources and meanings:
* [Greasy Fork author JSON](https://api.greasyfork.org/en/users/929592.json): current published scripts and sum of their public install counters, not distinct users.
* [Mozilla AMO public add-on API](https://addons.mozilla.org/api/v5/addons/addon/youtube-master-hub/): average daily users and weekly downloads, distinct metrics.
* [GitHub public repository API](https://docs.github.com/en/rest/repos/repos#get-a-repository): stars/forks of three named public projects; not private traffic or clones.
* [GitHub public release API](https://docs.github.com/en/rest/releases/releases): public releases and aggregate download count of all uploaded release assets for YouTube Master Hub. Chrome ZIP asset downloads are a subset, not additional users or Chrome Web Store installs. Pagination exceeding the bounded collector is treated as unavailable, not silently truncated.
* Microsoft Edge's documented [analytics dashboard](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/extensions-analytics) requires publisher access. The snapshot does not use private dashboard data. No verified public counter has been adopted for Opera or Edge; the UI explicitly shows unavailable.
