"""Local order repair adapters. Each actionable replacement is scoped to the style block."""

from pathlib import Path
import re

from repair import Edit

STYLE = re.compile(r"(<style>)(.*?)(</style>)", re.S)
LIVE_BREAKPOINTS = [
    ("@media (max-width: 52em)", "@media (max-width: 1056px)"),
    ("@media (max-width: 44em)", "@media (max-width: 672px)"),
]
LIVE_HEADER = (
    "thead { position: absolute; clip-path: inset(50%); width: var(--ds-size-icon); }",
    "thead { display: block; position: absolute; width: 0; height: 0; overflow: hidden; "
    "clip-path: inset(50%); white-space: nowrap; }",
)
# One defect per fixture. Expected replacements encode the intended UI semantics.
FIXTURES = {
    "toolbar-padding": (".tools { padding: 19px;", ".tools { padding: var(--ds-space-16);"),
    "heading-separation": (".heading { margin-bottom: 21px;", ".heading { margin-bottom: var(--ds-space-24);"),
    "brand-spacing": (".brand { gap: var(--ds-space-13) }", ".brand { gap: var(--ds-space-12) }"),
    "nav-row-spacing": ("space-between; gap: 17px }", "space-between; gap: var(--ds-space-16) }"),
    "header-color": ("header { background: #181818;", "header { background: var(--ds-color-on-surface);"),
    "toolbar-radius": ("border-radius: 3px; pointer-events: none }",
                        "border-radius: var(--ds-radius-xs); pointer-events: none }"),
    "table-control-font": ("thead { display: none }\n      tbody tr { font-size: 19px;",
                           "thead { display: none }\n      tbody tr {"),
    "action-gap": ("#process { gap: 23px }", "#process { gap: var(--ds-space-24) }"),
}
NEGATIVE = "business-scope"
KIND = "orders"
REVISIONS = {"live-orders-breakpoints": "1"}


def _match_style(html):
    matches = list(STYLE.finditer(html))
    if len(matches) != 1:
        raise ValueError("Expected one local inline style block")
    return matches[0]


def replace_style(html, replacements):
    match = _match_style(html)
    value = match[2]
    for bad, fixed in replacements:
        if value.count(bad) != 1:
            return html
        value = value.replace(bad, fixed, 1)
    return html[:match.start(2)] + value + html[match.end(2):]


def unchanged_behavior(before, after):
    a, b = _match_style(before), _match_style(after)
    return (before[:a.start(2)], before[a.end(2):]) == (after[:b.start(2)], after[b.end(2):])


def synthesize(name, html):
    if name == NEGATIVE:
        if html.count("state.textContent = '已发货';") != 1:
            raise ValueError("Cannot seed order status defect")
        return html.replace("state.textContent = '已发货';", "state.textContent = '处理中';", 1)
    faulty, intended = FIXTURES[name]
    candidate = replace_style(html, [(intended, faulty)])
    if candidate == html:
        raise ValueError("Fixture no longer matches source")
    return candidate


def propose(case, html, cause, strategy):
    if strategy != "primary":
        return None  # No approved alternative local transform for these fixtures.
    if case == "live-orders-breakpoints" and cause == "lint:breakpoint":
        result = replace_style(html, LIVE_BREAKPOINTS)
    elif case == "live-orders-breakpoints" and cause == "audit:mobile-table-header":
        result = replace_style(html, [LIVE_HEADER])
    elif case in FIXTURES and cause.startswith("lint:"):
        result = replace_style(html, [FIXTURES[case]])
    else:
        return None
    if not unchanged_behavior(html, result):
        raise ValueError("Repair touched content outside style block")
    return Edit(result)
