import unittest
from badges import github_badges, google_badges, github_unlock_date, select_github_date, collect_google_page
class BadgeTest(unittest.TestCase):
    def test_github_duplicates_and_tier(self):
        item='<a href="/efem360?achievement=pull-shark"><img alt="Achievement: Pull Shark" src="https://github.githubassets.com/assets/pull-shark.png"><span class="achievement-tier-label">x2</span></a>'
        results=github_badges('<h2>Earned achievements</h2>'+item+item)
        self.assertEqual(len(results),1)
        self.assertEqual(results[0]['tier'],'x2')
    def test_github_unlock_dates(self):
        self.assertEqual(github_unlock_date('2026-12-09T08:21:12Z'),'2026-12-09')
        self.assertIsNone(github_unlock_date('2026-02-30T08:21:12Z'))
        self.assertIsNone(github_unlock_date('2026-12-09'))
        self.assertIsNone(github_unlock_date('Pull Shark'))
        rows=[('2026-12-09T08:21:12Z','Bronze unlocked'),('2026-12-05T18:33:56Z','First unlocked')]
        self.assertEqual(select_github_date(rows,'x2'),'2026-12-09')
        self.assertEqual(select_github_date(rows,''),'2026-12-05')
        self.assertIsNone(select_github_date(rows,'x3'))
    def test_google_explicit_single_counter(self):
        card=lambda title,asset,counter: f'<div class="badge"><h4 class="badge-title">{title}</h4><div class="badge-date">Jan 2, 2027</div><div class="badge-icon-wrapper"><img src="https://www.gstatic.com/googledevelopers/profile/badges/{asset}/badge.svg">{counter}</div></div>'
        data=google_badges(card('Test one','one','<span class="badge-icon-counter">1</span>')+card('No counter','other',''))
        self.assertEqual(data[0]['counter'],1)
        self.assertNotIn('counter',data[1])
    def card(self,title,asset,date="Jan 2, 2027",classes="badge"):
        return f'<div class="{classes}"><h4 class="badge-title">{title}</h4><div class="badge-date">{date}</div><div class="badge-icon-wrapper"><img src="https://www.gstatic.com/googledevelopers/profile/badges/{asset}/badge.svg"></div></div>'
    def test_all_earned_with_shared_artwork_and_progress(self):
        cards=[self.card(f"Earned {i}", "shared" if i in (7,16,23) else f"asset{i}") for i in range(24)]
        progress=self.card("Unfinished","progress","In progress","badge in-progress")
        records=google_badges("".join(cards)+progress)
        self.assertEqual(len(records),24)
        self.assertEqual(len({r["id"] for r in records}),24)
        self.assertEqual(len({r["image"] for r in records}),22)
        self.assertNotIn("Unfinished",[r["title"] for r in records])
        self.assertEqual({r["title"]:r["id"] for r in records},{r["title"]:r["id"] for r in google_badges("".join(reversed(cards)))})
    def test_invalid_earned_or_duplicate_identity_preserves_previous(self):
        good=self.card("Earned","good")
        for invalid in [self.card("Incomplete","unknown",""),self.card("Invalid date","unknown","Feb 30, 2027"),good]:
            with self.subTest(invalid=invalid):
                with self.assertRaises(RuntimeError):google_badges(good+invalid)
    def test_native_public_grid_expand_and_failure(self):
        import shutil
        from playwright.sync_api import sync_playwright
        exe=shutil.which("google-chrome") or shutil.which("chromium")
        if not exe:self.skipTest("Native Chromium not installed")
        initial="".join(self.card(f"Earned {i}",f"asset{i}") for i in range(16))
        additional="".join(self.card(f"Earned {i}",f"asset{i}") for i in range(16,24))
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True,executable_path=exe,args=["--disable-dev-shm-usage"])
            try:
                page=browser.new_page()
                page.route("https://**/*",lambda route:route.abort())
                page.set_content(f'<main>{initial}<div id="more" hidden>{additional}</div><button id="expand">Expand to see all</button></main><script>const more=document.getElementById("more");const content=more.innerHTML;more.innerHTML="";document.getElementById("expand").onclick=e=>{{e.target.textContent="Collapse to see less";setTimeout(()=>{{more.hidden=false;more.innerHTML=content}},80)}};</script>')
                self.assertEqual(len(collect_google_page(page)),24)
                page.set_content(f'<main>{initial}<button>Expand to see all</button></main>')
                # Failure path with an ambiguous expansion control is immediate,
                # never an accepted 16-card snapshot.
                page.locator("main").evaluate("el=>{let b=document.createElement('button');b.textContent='Expand to see all';el.append(b)}")
                with self.assertRaises(Exception):collect_google_page(page)
            finally:browser.close()
if __name__=='__main__': unittest.main()
