import unittest
from badges import github_badges, google_badges, github_unlock_date, select_github_date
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
        card=lambda title,asset,counter: f'<div class="badge"><h4 class="badge-title">{title}</h4><div class="badge-icon-wrapper"><img src="https://www.gstatic.com/googledevelopers/profile/badges/{asset}/badge.svg">{counter}</div></div>'
        data=google_badges(card('Test one','one','<span class="badge-icon-counter">1</span>')+card('No counter','other',''))
        self.assertEqual(data[0]['counter'],1)
        self.assertNotIn('counter',data[1])
if __name__=='__main__': unittest.main()
