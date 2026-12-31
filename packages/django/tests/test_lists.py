"""The list filter and the stories output the same elements, classes and meaningful attributes as their GGDS
documentation examples."""
from datetime import date

from django.test import SimpleTestCase
from django.utils.safestring import mark_safe

from .test_new_components import example, render, shape

YEARS = [{"value": "", "label": "All years"}] + [{"value": y, "label": y} for y in ("2026", "2025", "2024")]
ORDER = [{"value": "", "label": "Newest first"}, {"value": "oldest", "label": "Oldest first"}]


def picture(src):
    return mark_safe(f'<img class="ggds-story__picture" src="{src}" alt="" width="480" height="320" loading="lazy">')


class ListTests(SimpleTestCase):
    def test_list_filter(self):
        fields = [{"name": "year", "label": "Year", "options": YEARS}, {"name": "order", "label": "Order", "options": ORDER}]
        html = render('{% ggds_list_filter "/news/" "Filter the news" "news" fields "Show results" keep=keep %}',
                      fields=fields, keep={"kind": "news", "q": ""})
        self.assertEqual(shape(html), shape(example("list-filter/examples/1-news.html")))
        self.assertNotIn('name="q"', html, "an empty kept value is left out")

    def test_list_filter_with_a_search_box(self):
        fields = [{"kind": "search", "name": "q", "label": "Find a law by title or number", "value": "licence", "wide": True},
                  {"name": "type", "label": "Type", "options": [{"value": "", "label": "All types"},
                                                                {"value": "act", "label": "Acts"},
                                                                {"value": "regulation", "label": "Regulations"}]},
                  {"name": "group", "label": "Group by", "options": [{"value": "type", "label": "Type of law"},
                                                                    {"value": "year", "label": "Year"}]}]
        html = render('{% ggds_list_filter "/laws/" "Find a law" "laws" fields "Show" clear=clear primary=True search=True %}',
                      fields=fields, clear={"href": "/laws/", "label": "Clear"})
        self.assertEqual(shape(html), shape(example("list-filter/examples/2-search.html")))

    def test_stories(self):
        stories = [
            {"href": "/news/coverage-in-the-north/", "title": "New masts", "tag": "News", "date": date(2026, 10, 30),
             "summary": "Forty towns.", "picture": picture("/a.svg")},
            {"href": "/news/service-restored/", "title": "Restored", "tag": "Official notice", "tag_class": "ggds-tag--warning",
             "date": date(2026, 10, 26), "summary": "Back to normal."},
            {"href": "/news/newsletter-may-august-2026/", "title": "Newsletter", "tag": "Publication", "date": date(2026, 10, 1),
             "summary": "Four months.", "picture": picture("/b.svg")},
        ]
        html = render("{% ggds_stories stories %}", stories=stories)
        self.assertEqual(shape(html), shape(example("story/examples/1-news.html")))
        self.assertIn('<time datetime="2026-10-30">30 October 2026</time>', html)
