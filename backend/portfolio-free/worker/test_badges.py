import unittest
from badges import github_badges, google_badges
class BadgeTest(unittest.TestCase):
    def test_github_duplicates_and_tier(self):
        item='<a href="/efem360?achievement=pull-shark"><img alt="Achievement: Pull Shark" src="https://github.githubassets.com/assets/pull-shark.png"><span class="achievement-tier-label">x2</span></a>'
        results=github_badges('<h2>Earned achievements</h2>'+item+item)
        self.assertEqual(len(results),1)
        self.assertEqual(results[0]['tier'],'x2')
    def test_google_explicit_single_counter(self):
        card=lambda title,asset,counter: f'<div class="badge"><h4 class="badge-title">{title}</h4><div class="badge-icon-wrapper"><img src="https://www.gstatic.com/googledevelopers/profile/badges/{asset}/badge.svg">{counter}</div></div>'
        data=google_badges(card('Test one','one','<span class="badge-icon-counter">1</span>')+card('No counter','other',''))
        self.assertEqual(data[0]['counter'],1)
        self.assertNotIn('counter',data[1])
if __name__=='__main__': unittest.main()
