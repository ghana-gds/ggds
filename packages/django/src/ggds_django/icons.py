"""GGDS icons: the @ggds/icons set (packages/icons), copied into icons.json by build.mjs."""
import json
from functools import cache
from pathlib import Path

from django.utils.html import format_html
from django.utils.safestring import SafeString, mark_safe


@cache
def _icons() -> dict[str, str]:
    return json.loads((Path(__file__).parent / "icons.json").read_text())


def _stroke_width(size) -> str:
    """1.5 for sizes up to 32px, 48/size above, so from 32px the stroke renders as 2px."""
    try:
        s = float(size)
    except (TypeError, ValueError):
        s = 20
    if s <= 32:
        return "1.5"
    v = round(48 / s, 2)
    return str(int(v)) if v.is_integer() else str(v)


def icon(name: str, cls: str, size=20) -> SafeString:
    """An icon as SVG markup, hidden from screen readers: the text beside it names it."""
    paths = _icons().get(name) or _icons()["services"]
    return format_html(
        '<svg class="{}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{}" '
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">{}</svg>',
        cls,
        _stroke_width(size),
        mark_safe(paths),
    )
