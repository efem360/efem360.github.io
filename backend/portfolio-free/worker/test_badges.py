import unittest
from badges import github_badges, google_badges, github_unlock_date, select_github_date, collect_google_page, enrich_google_details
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
        return f'<div class="{classes}"><button aria-label="{title}">{title}</button><h4 class="badge-title">{title}</h4><div class="badge-date">{date}</div><div class="badge-icon-wrapper"><img src="https://www.gstatic.com/googledevelopers/profile/badges/{asset}/badge.svg"></div></div>'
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
        additional="".join(self.card(f"Earned {i}",f"asset{i}") for i in range(16,30))
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True,executable_path=exe,args=["--disable-dev-shm-usage"])
            try:
                page=browser.new_page()
                page.route("https://**/*",lambda route:route.abort())
                page.set_content(f'<main>{initial}<div id="more" hidden>{additional}</div><button id="expand">Expand to see all</button><dialog id="detail"><button aria-label="Close">Close</button><div class="badge-details-modal-image"><img></div><h2 class="badge-details-modal-title"></h2><span class="badge-details-modal-subtitle"></span><p class="badge-details-modal-description"></p></dialog></main><script>const more=document.getElementById("more");const content=more.innerHTML;more.innerHTML="";document.getElementById("expand").onclick=e=>{{e.target.textContent="Collapse to see less";setTimeout(()=>{{more.hidden=false;more.innerHTML=content}},80)}};const detail=document.getElementById("detail");document.querySelector("main").onclick=e=>{{const b=e.target.closest(".badge button");if(!b)return;const card=b.closest(".badge");detail.querySelector("h2").textContent=card.querySelector("h4").textContent;detail.querySelector("span").textContent="Earned "+card.querySelector(".badge-date").textContent;detail.querySelector("img").src=card.querySelector("img").src;detail.querySelector("p").textContent="Official fixture explanation. "+"Long explanation. ".repeat(15)+".ends";detail.showModal()}};detail.querySelector("button").onclick=()=>detail.close();</script>')
                records=collect_google_page(page)
                self.assertEqual(len(records),30)
                self.assertTrue(all(r["description"]=="Official fixture explanation. "+"Long explanation. "*15+".ends" for r in records))
                page.locator("#detail p").evaluate("el=>el.className='unverified-description'")
                with self.assertRaises(RuntimeError):collect_google_page(page)
                page.set_content(f'<main>{initial}<button>Expand to see all</button></main>')
                # Failure path with an ambiguous expansion control is immediate,
                # never an accepted 16-card snapshot.
                page.locator("main").evaluate("el=>{let b=document.createElement('button');b.textContent='Expand to see all';el.append(b)}")
                with self.assertRaises(Exception):collect_google_page(page)
            finally:browser.close()
if __name__=='__main__': unittest.main()
