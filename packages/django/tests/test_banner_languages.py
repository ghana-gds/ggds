"""The banner lists the site's languages beside "How to tell", with the same elements, classes and meaningful
attributes as its GGDS documentation example."""
from django.test import SimpleTestCase

from .test_new_components import example, render, shape

LANGS = [{"code": "en", "href": "/"}, {"code": "fr", "href": "/fr/"}]


class BannerLanguagesTests(SimpleTestCase):
    def test_the_languages_share_a_row_with_the_details(self):
        html = render('{% ggds_banner short_name="EA" host="example.gov.gh" official=True languages=langs current="en" %}', langs=LANGS)
        got, ex = shape(html), shape(example("banner/examples/3-languages.html"))
        self.assertEqual(got[:3], ex[:3], "the section, its row and the details")
        nav = lambda s: s[[t for t, _ in s].index("nav"):]  # noqa: E731
        self.assertEqual(nav(got), nav(ex), "the languages, English marked current")

    def test_no_row_without_languages(self):
        html = render('{% ggds_banner short_name="EA" host="example.gov.gh" %}')
        self.assertNotIn("ggds-banner__row", html)
        self.assertNotIn("ggds-language-switcher", html)
