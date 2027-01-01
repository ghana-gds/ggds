"""The back link, phase banner, side navigation, contents list, language switcher, cookie banner and character count
output the same elements, classes and meaningful attributes as their GGDS documentation examples."""
from html.parser import HTMLParser
from pathlib import Path

from django import forms
from django.template import Context, Template
from django.test import RequestFactory, SimpleTestCase, override_settings
from django.utils.safestring import mark_safe

EXAMPLES = Path(__file__).resolve().parents[2] / "html" / "components"
KEEP = ("class", "href", "id", "aria-label", "aria-current", "aria-labelledby", "aria-describedby", "aria-invalid", "role",
        "type", "for", "name", "value", "method", "action", "lang", "hreflang", "data-ggds-module", "data-ggds-max")


class Shape(HTMLParser):
    def __init__(self):
        super().__init__()
        self.out = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.out.append((tag, tuple((k, a[k] or "") for k in KEEP if k in a)))


def shape(html):
    s = Shape()
    s.feed(html)
    return s.out


def example(path):
    return (EXAMPLES / path).read_text("utf-8").split("-->", 1)[1]


def render(src, path="/", **ctx):
    return Template("{% load ggds %}" + src).render(Context({"request": RequestFactory().get(path), **ctx}))


SIDE = [{"label": "Licences", "href": "/services/licences/"},
        {"label": "Fees and charges", "href": "/services/fees/", "links": [
            {"label": "Broadcasting fees", "href": "/services/fees/broadcasting/"},
            {"label": "Telecoms fees", "href": "/services/fees/telecoms/"}]},
        {"label": "Equipment approval", "href": "/services/type-approval/"}]


class NewComponentTests(SimpleTestCase):
    def test_back_link(self):
        html = render('{% ggds_back_link "/services/licence/apply/contact/" %}')
        self.assertEqual(shape(html), shape(example("back-link/examples/1-default.html")))
        self.assertIn(">Back<", html)

    def test_phase_banner(self):
        html = render('{% ggds_phase_banner "beta" feedback_href="/feedback/" %}')
        self.assertEqual(shape(html), shape(example("phase-banner/examples/1-beta.html")))
        self.assertIn('Your <a href="/feedback/">feedback</a> will help', html)
        with self.assertRaises(ValueError):
            render('{% ggds_phase_banner "gamma" %}')

    def test_side_navigation_marks_the_current_page_and_opens_its_pages(self):
        html = render("{% ggds_side_nav items %}", path="/services/fees/", items=SIDE)
        self.assertEqual(shape(html), shape(example("side-navigation/examples/1-default.html")))
        closed = render("{% ggds_side_nav items %}", path="/services/licences/", items=SIDE)
        self.assertNotIn("ggds-side-nav__list--sub", closed, "only the current page's pages are shown")

    def test_contents_list(self):
        items = [("Who needs a licence", "#who-needs-a-licence"), ("What it costs", "#what-it-costs"), ("How to apply", "#how-to-apply")]
        html = render("{% ggds_contents items %}", items=items)
        self.assertEqual(shape(html), shape(example("contents-list/examples/1-default.html")))
        self.assertIn(">On this page<", html)

    @override_settings(LANGUAGES=[("en", "English"), ("tw", "Twi"), ("ee", "Ewe"), ("gaa", "Ga"), ("ha", "Hausa"), ("dag", "Dagbani")], LANGUAGE_CODE="en")
    def test_language_switcher_names_each_language_in_its_own_language(self):
        links = [{"code": c, "href": h} for c, h in [("en", "/"), ("tw", "/tw/"), ("ee", "/ee/"), ("gaa", "/gaa/"), ("ha", "/ha/"), ("dag", "/dag/")]]
        html = render("{% ggds_language_switcher links current='en' %}", links=links)
        self.assertEqual(shape(html), shape(example("language-switcher/examples/1-default.html")))
        self.assertIn('lang="ee" hreflang="ee">Eʋegbe<', html)
        auto = render("{% ggds_language_switcher %}")
        self.assertEqual(auto.count("ggds-language-switcher__link"), 6, "every language in settings.LANGUAGES")

    def test_language_switcher_is_left_out_with_one_language(self):
        self.assertEqual(render("{% ggds_language_switcher links %}", links=[{"code": "en", "href": "/"}]).strip(), "")

    def test_cookie_banner_asks_confirms_and_then_goes(self):
        ask = render('{% ggds_cookie_banner "Example Agency" %}')
        self.assertEqual(shape(ask), shape(example("cookie-banner/examples/1-question.html")))
        accepted = render('{% ggds_cookie_banner "Example Agency" choice="accept" %}')
        self.assertEqual(shape(accepted), shape(example("cookie-banner/examples/2-accepted.html")))
        self.assertIn("You have accepted analytics cookies.", accepted)
        self.assertIn("You have rejected analytics cookies.", render('{% ggds_cookie_banner "A" choice="reject" %}'))
        self.assertEqual(render('{% ggds_cookie_banner "A" choice="hidden" %}').strip(), "")
        with_token = render('{% ggds_cookie_banner "A" %}', csrf_token="abc")
        self.assertIn('name="csrfmiddlewaretoken" value="abc"', with_token)


class CountedForm(forms.Form):
    details = forms.CharField(label="Describe the problem", help_text="Include dates, amounts and any reference numbers",
                              max_length=500, widget=forms.Textarea(attrs={"rows": 5}))


class SummaryForm(forms.Form):
    summary = forms.CharField(label="Summarise the problem", max_length=100, widget=forms.Textarea(attrs={"rows": 3}))


@override_settings(FORM_RENDERER="ggds_django.forms.GGDSFormRenderer")
class CharacterCountTests(SimpleTestCase):
    def test_a_textarea_with_a_limit_gets_a_count_and_no_maxlength(self):
        html = str(CountedForm(auto_id="%s")["details"].as_field_group())
        self.assertEqual(shape(html), shape(example("character-count/examples/1-default.html")))
        self.assertNotIn("maxlength", html)
        self.assertIn("You can enter up to 500 characters", html)
        self.assertIn('data-ggds-remaining-other="You have {count} characters remaining"', html)

    def test_too_many_characters_is_an_error(self):
        form = SummaryForm({"summary": "x" * 112}, auto_id="%s")
        self.assertFalse(form.is_valid())
        html = str(form["summary"].as_field_group())
        self.assertEqual(shape(html), shape(example("character-count/examples/2-error.html")))


class AppFrameTests(SimpleTestCase):
    """Search, chips and the app frame's parts (ggds-app.css) match their examples."""

    @staticmethod
    def after(tags, first):
        return tags[next(i for i, t in enumerate(tags) if t[0] == first):]

    def test_search_and_chips(self):
        self.assertEqual(shape(render('{% ggds_search "/search/" value="renew a licence" %}')), shape(example("search/examples/1-default.html")))
        chips = [{"label": "Licence fees", "href": "/licences/fees/"}, {"label": "How long it takes", "href": "/licences/how-long/"},
                 {"label": "Check a licence", "href": "/licences/check/"}]
        self.assertEqual(shape(render('{% ggds_chips "People also ask:" "also-ask" chips %}', chips=chips)), shape(example("chips/examples/1-default.html")))

    def test_app_bar(self):
        logo = '<svg class="ggds-app-bar__logo" viewBox="0 0 36 36" aria-hidden="true" focusable="false"><rect width="36" height="36" fill="currentColor"/></svg>'
        html = render('{% ggds_app_bar name="Example Agency" full="Example Agency for Public Services" logo=logo language_href="/language/" language_label="English" language_sheet="language" %}',
                      logo=mark_safe(logo))
        self.assertEqual(shape(html), self.after(shape(example("app-bar/examples/1-home.html")), "header"))
        html = render('{% ggds_app_bar back_href="/services/" back_page="Services" title="Renew a licence" %}')
        self.assertEqual(shape(html), self.after(shape(example("app-bar/examples/2-inner-page.html")), "header"))
        self.assertIn('aria-label="Back to Services"', html)

    def test_rows_and_sheet(self):
        rows = [{"label": "Renew a licence", "href": "/renew/", "hint": "Online, in about 15 minutes"},
                {"label": "Make a complaint", "href": "/complain/", "hint": "We reply within 10 working days"},
                {"label": "Find an office", "href": "/offices/", "hint": "Addresses and opening hours"}]
        self.assertEqual(shape(render("{% ggds_rows rows %}", rows=rows)), shape(example("row/examples/1-default.html")))
        call = [{"label": "Example Agency", "href": "tel:+233000000000", "hint": "[PHONE NUMBER]"},
                {"label": "Emergency", "href": "tel:112", "hint": "112, at any time"}]
        html = render('{% ggds_sheet "call-us" "Call us" intro="Monday to Friday, 8am to 5pm." rows=call %}', call=call)
        self.assertEqual(shape(html), self.after(shape(example("sheet/examples/1-call-us.html")), "dialog"))

    def test_action_bar_and_install(self):
        html = render('{% ggds_action_bar "/renew/start/" "Start now" %}')
        self.assertEqual(shape(html), self.after(shape(example("action-bar/examples/1-default.html")), "div"))
        html = render('{% ggds_install "Example Agency" %}')
        self.assertEqual(shape(html), shape(example("install/examples/1-default.html")))
        self.assertIn(" hidden>", html)
        self.assertIn("Add Example Agency to your home screen", html)

    def test_language_switcher_rows(self):
        links = [{"code": "en", "href": "/"}, {"code": "fr", "href": "/fr/"}]
        html = render('{% ggds_language_switcher links=links current="en" rows=True %}', links=links)
        self.assertEqual(shape(html), shape(example("language-switcher/examples/2-rows.html")))
