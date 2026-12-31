#!/usr/bin/env python3
"""Generate the crawlable per-transition pages under /transitions/.

The interactive detail view (detail.html?t=slug) builds everything client
side, so search engines only ever saw one URL for the whole library. This
script renders one static page per transition — real <h1>, description and
code, plus a hub page that links them all, and rewrites sitemap.xml.

For AI agents and answer engines it also writes a Markdown copy of every
page (/transitions/<slug>.md), /llms.txt, /llms-full.txt and /facts.html,
so counts, prices and install commands read the same everywhere. The
prices and product lines below are kept by hand: update them with pro.html.

Input is scripts/transitions-data.json, scraped from the running app (the
snippets there are the exact output of detail.html's own snippet builder).
Pro transitions are paywalled, so their pages carry the demo and the Pro
pitch but no source.

    python3 scripts/build-transition-pages.py
"""

import datetime
import html
import json
import os
import re
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "scripts", "transitions-data.json")
OUT_DIR = os.path.join(ROOT, "transitions")
SITE = "https://transitions.dev"

# Hand-written pages that belong in the sitemap: (path, priority, changefreq,
# file whose last commit is the page's lastmod). The paths match each page's
# own canonical. detail.html is left out on purpose: its ?t= views point
# their canonical at the static pages below, only the docs are listed.
STATIC_PAGES = [
    ("/", "1.0", "weekly", "index.html"),
    ("/library.html", "0.9", "weekly", "library.html"),
    ("/transitions/", "0.9", "weekly", "scripts/transitions-data.json"),
    ("/pro.html", "0.9", "weekly", "pro.html"),
    ("/skill.html", "0.8", "monthly", "skill.html"),
    ("/agent.html", "0.8", "monthly", "agent.html"),
    ("/mcp.html", "0.7", "monthly", "mcp.html"),
    ("/refine.html", "0.7", "monthly", "refine.html"),
    ("/builder.html", "0.7", "monthly", "builder.html"),
    ("/community.html", "0.7", "weekly", "community.html"),
    ("/facts.html", "0.6", "monthly", "scripts/build-transition-pages.py"),
    ("/detail.html?doc=introduction", "0.6", "monthly", "detail.html"),
    ("/detail.html?doc=installation", "0.6", "monthly", "detail.html"),
    ("/detail.html?doc=installation-agent", "0.6", "monthly", "detail.html"),
    ("/detail.html?doc=accessibility", "0.5", "monthly", "detail.html"),
]

# Prices and products as pro.html and the product pages state them.
PRICING = [
    ("Free", "$0", "the open library, the free skill, the Free Motion Agent (unlimited scans, 10 hosted polish fixes a month) and 100 Builder credits a month"),
    ("Pro", "$12/month", "one seat, the full Pro library and Pro skill, 600 Builder credits a month (1,200 for $22, 2,500 for $42)"),
    ("Business", "$59/month", "5 Pro seats in one organization (+$12 per extra seat), 900 credits per seat and the Full Motion Agent with 200 hosted fixes a month"),
    ("Lifetime", "$149 once", "Pro for one seat forever, with 4,000 Builder credits once"),
]
PRODUCTS = [
    ("Library", "/library.html", "every transition with a live demo, copy-ready CSS and React"),
    ("CLI", "/detail.html?doc=installation", "adds a transition to a project from the terminal; free ones need no account: `npx transitions-dev add card-resize`"),
    ("Skill", "/skill.html", "teaches Claude Code, Cursor, Codex, Copilot and Gemini CLI the recipes and the motion rules: `npx skills add Jakubantalik/transitions.dev`"),
    ("Motion Agent", "/agent.html", "scans a codebase for missing or janky motion, scores it, and fixes it as diffs or pull requests: `npx transitions-agent`, then `npx transitions-agent fix`"),
    ("Refine", "/refine.html", "docks a live timeline onto your running app to tune transitions with an agent: `npx transitions-refine live`"),
    ("Builder", "/builder.html", "builds interactive UI components with AI from a prompt, a screenshot or a library remix"),
    ("Community", "/community.html", "components people built and published with the Builder"),
    ("MCP", "/mcp.html", "the Builder's agent inside your coding agent (Pro and Business): `claude mcp add --transport http transitions-ui https://api.transitions.dev/ui/mcp`"),
    ("Pricing", "/pro.html", "Free, Pro, Business and Lifetime plans"),
]
DOCS = [
    ("Introduction", "introduction"),
    ("Installation", "installation"),
    ("Installation for agents", "installation-agent"),
    ("Accessibility", "accessibility"),
]


def last_commit_date(rel):
    """YYYY-MM-DD of the last commit touching a file, or None outside git."""
    try:
        out = subprocess.run(["git", "log", "-1", "--format=%cs", "--", rel], cwd=ROOT,
                             capture_output=True, text=True, timeout=10).stdout.strip()
        return out or None
    except Exception:
        return None

SHELL = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{title}</title>
  <meta name="description" content="{description}" />
  <link rel="canonical" href="{canonical}" />
  <meta name="robots" content="index, follow" />

  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Transitions.dev" />
  <meta property="og:title" content="{og_title}" />
  <meta property="og:description" content="{description}" />
  <meta property="og:url" content="{canonical}" />
  <meta property="og:image" content="{SITE}/assets/og-main.jpg" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{og_title}" />
  <meta name="twitter:description" content="{description}" />
  <meta name="twitter:image" content="{SITE}/assets/og-main.jpg" />

  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <script type="application/ld+json">{jsonld}</script>{alternate}

  <!-- Theme boot: same key the rest of the site uses, applied before
       paint so the page never flashes the wrong theme. -->
  <script>
    (function () {{
      try {{
        var stored = localStorage.getItem("tdev:theme");
        var dark = stored
          ? stored === "dark"
          : (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
        if (dark) document.documentElement.setAttribute("data-theme", "dark");
      }} catch (e) {{}}
    }})();
  </script>
  <style>
    :root {{
      color-scheme: light;
      --bg: #fdfdfd;
      --text: #0d0d0d;
      --text-muted: #6c6c6c;
      --card-bg: #ffffff;
      --card-border: rgba(0, 0, 0, 0.06);
      --chip-bg: #f4f4f4;
      --code-bg: #f7f7f7;
      --font-sans: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      --font-mono: "Roboto Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
    }}
    html[data-theme="dark"] {{
      color-scheme: dark;
      --bg: #121212;
      --text: #ffffff;
      --text-muted: rgba(202, 202, 202, 0.7);
      --card-bg: #181818;
      --card-border: rgba(255, 255, 255, 0.07);
      --chip-bg: rgba(255, 255, 255, 0.06);
      --code-bg: #181818;
    }}
    * {{ box-sizing: border-box; }}
    body {{
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
    }}
    .wrap {{ max-width: 720px; margin: 0 auto; padding: 24px 20px 96px; }}
    .topbar {{ display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 56px; }}
    .brand {{ font-size: 15px; font-weight: 500; color: var(--text); text-decoration: none; }}
    .brand span {{ color: var(--text-muted); }}
    .topbar nav {{ display: flex; gap: 16px; }}
    .topbar nav a {{ font-size: 13px; color: var(--text-muted); text-decoration: none; }}
    .topbar nav a:hover {{ color: var(--text); }}
    .crumb {{ font-size: 13px; color: var(--text-muted); margin: 0 0 12px; }}
    .crumb a {{ color: var(--text-muted); text-decoration: none; }}
    .crumb a:hover {{ text-decoration: underline; }}
    h1 {{ font-size: 32px; line-height: 1.2; letter-spacing: -0.01em; margin: 0 0 8px; }}
    .lede {{ font-size: 16px; line-height: 24px; color: var(--text-muted); margin: 0 0 24px; }}
    .pro-pill {{
      display: inline-flex; align-items: center; height: 20px; padding: 0 8px; margin-left: 8px;
      border-radius: 50px; background: rgba(0, 115, 255, 0.06); color: #0073ff;
      font-size: 11px; font-weight: 500; vertical-align: middle;
    }}
    html[data-theme="dark"] .pro-pill {{ background: rgba(85, 207, 255, 0.14); color: #7cd4ff; }}
    .cta-row {{ display: flex; flex-wrap: wrap; gap: 10px; margin: 0 0 48px; }}
    .btn {{
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      height: 40px; padding: 0 16px; border-radius: 26px;
      font-size: 13px; font-weight: 500; text-decoration: none; white-space: nowrap;
      transition: background-color 200ms cubic-bezier(0.22, 1, 0.36, 1);
    }}
    .btn--primary {{ background: #17181c; color: #fff; box-shadow: 0 1px 2px 0 rgba(0,0,0,0.2); }}
    .btn--primary:hover {{ background: #2a2a2a; }}
    html[data-theme="dark"] .btn--primary {{ background: #fff; color: #0d0d0d; }}
    .btn--secondary {{ background: var(--chip-bg); color: var(--text); }}
    h2 {{ font-size: 15px; font-weight: 500; margin: 40px 0 12px; }}
    p {{ font-size: 14px; line-height: 22px; color: var(--text-muted); }}
    pre {{
      margin: 0; padding: 20px; border-radius: 16px; overflow-x: auto;
      background: var(--code-bg); border: 1px solid var(--card-border);
    }}
    code {{ font-family: var(--font-mono); font-size: 12.5px; line-height: 1.7; color: var(--text); }}
    .related {{ margin-top: 56px; padding-top: 24px; border-top: 1px solid var(--card-border); }}
    .related ul {{ list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }}
    .related a {{
      display: inline-flex; align-items: center; height: 32px; padding: 0 12px;
      border-radius: 48px; background: var(--chip-bg); color: var(--text);
      font-size: 13px; text-decoration: none;
    }}
    .facts ul {{ margin: 0; padding-left: 20px; }}
    .facts li {{ font-size: 14px; line-height: 22px; color: var(--text-muted); margin: 6px 0; }}
    .facts a, .facts strong {{ color: var(--text); font-weight: 500; }}
    footer {{ margin-top: 56px; font-size: 13px; color: var(--text-muted); }}
    footer a {{ color: var(--text); text-decoration: none; }}
  </style>
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <a class="brand" href="/">Transitions<span>.dev</span></a>
      <nav>
        <a href="/transitions/">All transitions</a>
        <a href="/skill.html">Skill</a>
        <a href="/pro.html">Pro</a>
      </nav>
    </header>
{body}
  </div>
</body>
</html>
"""


def esc(s):
    return html.escape(s or "", quote=True)


def meta_desc(item):
    """Keep descriptions inside the ~155 char range search engines show."""
    base = f"{item['name']}: {item['sub']}."
    if item["pro"]:
        tail = " A Transitions Pro recipe with CSS, React and TypeScript variants."
    else:
        tail = " Copy-paste CSS and React, with reduced-motion support built in."
    out = base + tail
    return out[:157].rstrip()


def build_page(item, prev_item, next_item, related):
    slug, name, sub, pro = item["slug"], item["name"], item["sub"], item["pro"]
    canonical = f"{SITE}/transitions/{slug}/"
    title = f"{name} animation in CSS and React | Transitions.dev"
    desc = meta_desc(item)

    article = {
        "@type": "TechArticle",
        "headline": f"{name}: CSS and React transition",
        "description": desc,
        "url": canonical,
        "isPartOf": {"@type": "WebSite", "name": "Transitions.dev", "url": SITE + "/"},
        "author": {"@type": "Person", "name": "Jakub Antalik", "url": "https://jakubantalik.com"},
        "publisher": {"@type": "Organization", "name": "Transitions.dev", "url": SITE + "/"},
        "image": f"{SITE}/assets/og-main.jpg",
    }
    if MODIFIED:
        article["dateModified"] = MODIFIED
    if not pro:
        article["hasPart"] = {
            "@type": "SoftwareSourceCode",
            "name": f"{name} CSS",
            "programmingLanguage": "CSS",
            "codeSampleType": "full solution",
        }
    crumbs = {
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Transitions", "item": SITE + "/transitions/"},
            {"@type": "ListItem", "position": 3, "name": name, "item": canonical},
        ],
    }
    jsonld = {"@context": "https://schema.org", "@graph": [article, crumbs]}

    parts = []
    parts.append('    <p class="crumb"><a href="/">Home</a> / <a href="/transitions/">Transitions</a></p>')
    pill = '<span class="pro-pill">Pro</span>' if pro else ""
    parts.append(f"    <h1>{esc(name)}{pill}</h1>")
    parts.append(f'    <p class="lede">{esc(sub)}</p>')

    parts.append('    <div class="cta-row">')
    parts.append(f'      <a class="btn btn--primary" href="/detail.html?t={esc(slug)}">Open the live demo</a>')
    if pro:
        parts.append('      <a class="btn btn--secondary" href="/pro.html">Get Transitions Pro</a>')
    else:
        parts.append('      <a class="btn btn--secondary" href="/skill.html">Install with the Skill</a>')
    parts.append("    </div>")

    if pro:
        parts.append("    <h2>About this transition</h2>")
        parts.append(
            f"    <p>{esc(name)} is part of Transitions Pro. {esc(sub)}. "
            "The full source ships as CSS, React and TypeScript variants, in the Pro skill "
            'and through the npm package. <a href="/pro.html">See what Pro includes</a>.</p>'
        )
    else:
        parts.append("    <h2>CSS</h2>")
        parts.append(
            "    <p>Namespaced classes and motion tokens you can retune. "
            "The reduced-motion guard ships with the snippet.</p>"
        )
        parts.append(f"    <pre><code>{esc(item['css'])}</code></pre>")
        if len(item.get("react") or "") > 50:
            parts.append("    <h2>React</h2>")
            parts.append("    <p>Self-contained component; the styles inject themselves on first import.</p>")
            parts.append(f"    <pre><code>{esc(item['react'])}</code></pre>")

    parts.append('    <div class="related">')
    parts.append("      <h2>More transitions</h2>")
    parts.append("      <ul>")
    for r in related:
        parts.append(f'        <li><a href="/transitions/{esc(r["slug"])}/">{esc(r["name"])}</a></li>')
    parts.append("      </ul>")
    parts.append("    </div>")

    nav_bits = []
    if prev_item:
        nav_bits.append(f'<a href="/transitions/{esc(prev_item["slug"])}/">&larr; {esc(prev_item["name"])}</a>')
    if next_item:
        nav_bits.append(f'<a href="/transitions/{esc(next_item["slug"])}/">{esc(next_item["name"])} &rarr;</a>')
    if nav_bits:
        parts.append(f'    <footer>{" &middot; ".join(nav_bits)}</footer>')

    return SHELL.format(
        title=esc(title),
        og_title=esc(f"{name} animation | Transitions.dev"),
        description=esc(desc),
        canonical=canonical,
        SITE=SITE,
        jsonld=json.dumps(jsonld),
        alternate=f'\n  <link rel="alternate" type="text/markdown" href="/transitions/{esc(slug)}.md" />',
        body="\n".join(parts),
    )


def build_hub(items):
    free = [i for i in items if not i["pro"]]
    pro = [i for i in items if i["pro"]]
    desc = (
        f"All {len(items)} transitions in the Transitions.dev library: "
        "modals, dropdowns, toasts, loaders and more, each with copy-paste CSS and React."
    )
    jsonld = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "All transitions",
        "description": desc,
        "url": f"{SITE}/transitions/",
    }

    parts = [
        '    <p class="crumb"><a href="/">Home</a> / Transitions</p>',
        "    <h1>All transitions</h1>",
        f'    <p class="lede">{len(items)} production-ready UI transitions. '
        "Every one ships namespaced CSS with motion tokens and a reduced-motion guard.</p>",
        '    <div class="related" style="margin-top:0;border:0;padding-top:0">',
        f"      <h2>Free ({len(free)})</h2>",
        "      <ul>",
    ]
    for i in free:
        parts.append(f'        <li><a href="/transitions/{esc(i["slug"])}/">{esc(i["name"])}</a></li>')
    parts += ["      </ul>", f"      <h2>Pro ({len(pro)})</h2>", "      <ul>"]
    for i in pro:
        parts.append(f'        <li><a href="/transitions/{esc(i["slug"])}/">{esc(i["name"])}</a></li>')
    parts += ["      </ul>", "    </div>",
              '    <footer>For AI agents: <a href="/llms.txt">llms.txt</a> &middot; '
              '<a href="/facts.html">Facts</a></footer>']

    return SHELL.format(
        title=esc("All CSS transitions | Transitions.dev"),
        og_title=esc("All transitions | Transitions.dev"),
        description=esc(desc[:157]),
        canonical=f"{SITE}/transitions/",
        SITE=SITE,
        jsonld=json.dumps(jsonld),
        alternate="",
        body="\n".join(parts),
    )


def fence(code, lang):
    """A Markdown code fence that survives backticks inside the code."""
    ticks = "```"
    while ticks in code:
        ticks += "`"
    return f"{ticks}{lang}\n{code.rstrip()}\n{ticks}"


def build_markdown(item):
    slug, name, sub = item["slug"], item["name"], item["sub"]
    out = [f"# {name}", "", f"> {sub}.", "",
           f"- Page: {SITE}/transitions/{slug}/",
           f"- Live demo: {SITE}/detail.html?t={slug}",
           f"- Plan: {'Pro' if item['pro'] else 'Free'}", ""]
    if item["pro"]:
        out += ["Part of Transitions Pro. The source ships as CSS, React and TypeScript variants "
                f"in the Pro skill and through `npx transitions-dev add --pro`. Plans: {SITE}/pro.html", ""]
    else:
        out += ["## CSS", "", "Namespaced classes and motion tokens you can retune. "
                "The reduced-motion guard ships with the snippet.", "", fence(item["css"], "css"), ""]
        if len(item.get("react") or "") > 50:
            out += ["## React", "", "Self-contained component; the styles inject themselves on first import.",
                    "", fence(item["react"], "jsx"), ""]
    return "\n".join(out)


def facts(items):
    """The facts every summary of the site should agree on, as Markdown lines."""
    free = sum(1 for i in items if not i["pro"])
    pro = len(items) - free
    return [
        f"- Transitions: {len(items)} ({free} free, {pro} Pro). Every free recipe has its CSS source (and React, where it has one) on its page.",
        "- Made by Jakub Antalik (https://jakubantalik.com). Source: https://github.com/Jakubantalik/transitions.dev",
        "- Works with Claude Code, Cursor, Codex, GitHub Copilot and Gemini CLI.",
        "- Not to be confused with libraries.dev, the same maker's separate site: Border Beam, Thinking Orbs, "
        "Gooey, Voice Glow, Voice Ring, Bot Avatars, Liquid Metal, Image FX and Distortion Waves are "
        "libraries.dev products (https://libraries.dev/llms.txt), not Transitions.dev ones.",
    ]


def build_llms(items):
    free = [i for i in items if not i["pro"]]
    pro = [i for i in items if i["pro"]]
    out = ["# Transitions.dev", "",
           "> Production-ready UI transitions for web apps, built for AI coding agents: modals, dropdowns, "
           "toasts, tabs, loaders and more, each as namespaced CSS with motion tokens, a React component and "
           "a reduced-motion guard. Agents install the recipes as a skill, and the Motion Agent scans and "
           "fixes the motion in an existing codebase.", "",
           "## Facts", ""] + facts(items) + [
           f"- Prices as of {BUILT}: " + "; ".join(f"{n} {p}" for n, p, _ in PRICING) + f". Current prices: {SITE}/pro.html",
           "", "## Products", ""]
    out += [f"- [{n}]({SITE}{path}): {d}" for n, path, d in PRODUCTS]
    out += ["", "## Docs", ""]
    out += [f"- [{n}]({SITE}/detail.html?doc={d})" for n, d in DOCS]
    out += ["", f"## Free transitions ({len(free)})", ""]
    out += [f"- [{i['name']}]({SITE}/transitions/{i['slug']}.md): {i['sub']}." for i in free]
    out += ["", f"## Pro transitions ({len(pro)})", ""]
    out += [f"- [{i['name']}]({SITE}/transitions/{i['slug']}.md): {i['sub']}." for i in pro]
    out += ["", "## Optional", "",
            f"- [llms-full.txt]({SITE}/llms-full.txt): this file plus the full source of every free transition",
            f"- [Facts]({SITE}/facts.html): counts, products and prices on one page", ""]
    return "\n".join(out)


def plain(md):
    """Markdown line to plain text: drop the code backticks."""
    return re.sub(r"`([^`]+)`", r"\1", md)


def build_facts_page(items):
    rows = "\n".join("        <li>" + esc(plain(l[2:])) + "</li>" for l in facts(items))
    prices = "\n".join(f"        <li><strong>{esc(n)}</strong> {esc(p)}: {esc(d)}.</li>" for n, p, d in PRICING)
    prods = "\n".join(f'        <li><a href="{esc(path)}">{esc(n)}</a>: ' + esc(plain(d)) + ".</li>"
                      for n, path, d in PRODUCTS)
    body = f"""    <div class="facts">
    <p class="crumb"><a href="/">Home</a> / Facts</p>
    <h1>Transitions.dev facts</h1>
    <p class="lede">The numbers and names to use when describing Transitions.dev. Updated {BUILT}.</p>
    <h2>At a glance</h2>
    <ul>
{rows}
    </ul>
    <h2>Products</h2>
    <ul>
{prods}
    </ul>
    <h2>Pricing</h2>
    <ul>
{prices}
    </ul>
    <p>Current prices always live on the <a href="/pro.html">pricing page</a>. A Markdown version of this
    site for agents is at <a href="/llms.txt">/llms.txt</a>.</p>
    </div>"""
    jsonld = {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        "name": "Transitions.dev facts",
        "url": f"{SITE}/facts.html",
        "about": {"@type": "Organization", "name": "Transitions.dev", "url": SITE + "/",
                  "founder": {"@type": "Person", "name": "Jakub Antalik", "url": "https://jakubantalik.com"},
                  "sameAs": ["https://github.com/Jakubantalik/transitions.dev",
                             "https://www.npmjs.com/package/transitions-agent"]},
    }
    return SHELL.format(
        title=esc("Transitions.dev facts: transitions, products and pricing"),
        og_title=esc("Transitions.dev facts"),
        description=esc(f"Transitions.dev in numbers: {len(items)} UI transitions, the skill, Motion Agent, "
                        "Refine, Builder and MCP, and current plans and prices."[:157]),
        canonical=f"{SITE}/facts.html",
        SITE=SITE,
        jsonld=json.dumps(jsonld),
        alternate="",
        body=body,
    )


def build_sitemap(items):
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    def url(loc, prio, freq, mod):
        return (["  <url>", f"    <loc>{html.escape(loc)}</loc>"]
                + ([f"    <lastmod>{mod}</lastmod>"] if mod else [])
                + [f"    <changefreq>{freq}</changefreq>", f"    <priority>{prio}</priority>", "  </url>"])
    for path, prio, freq, src in STATIC_PAGES:
        lines += url(SITE + path, prio, freq, last_commit_date(src))
    for i in items:
        lines += url(f"{SITE}/transitions/{i['slug']}/", "0.7", "monthly", MODIFIED)
    lines.append("</urlset>")
    return "\n".join(lines) + "\n"


MODIFIED = last_commit_date("scripts/transitions-data.json")
BUILT = datetime.date.today().isoformat()


def main():
    items = json.load(open(DATA))
    items = [i for i in items if i.get("slug")]
    os.makedirs(OUT_DIR, exist_ok=True)

    for idx, item in enumerate(items):
        prev_item = items[idx - 1] if idx > 0 else None
        next_item = items[idx + 1] if idx + 1 < len(items) else None
        # Six neighbours, wrapping, so every page passes link equity on.
        related = [items[(idx + n) % len(items)] for n in range(1, 7)]
        d = os.path.join(OUT_DIR, item["slug"])
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "index.html"), "w") as f:
            f.write(build_page(item, prev_item, next_item, related))
        with open(os.path.join(OUT_DIR, item["slug"] + ".md"), "w") as f:
            f.write(build_markdown(item))

    with open(os.path.join(OUT_DIR, "index.html"), "w") as f:
        f.write(build_hub(items))
    with open(os.path.join(ROOT, "sitemap.xml"), "w") as f:
        f.write(build_sitemap(items))
    llms = build_llms(items)
    with open(os.path.join(ROOT, "llms.txt"), "w") as f:
        f.write(llms)
    with open(os.path.join(ROOT, "llms-full.txt"), "w") as f:
        f.write(llms + "\n\n" + "\n\n".join(build_markdown(i) for i in items if not i["pro"]) + "\n")
    with open(os.path.join(ROOT, "facts.html"), "w") as f:
        f.write(build_facts_page(items))

    print(f"{len(items)} transition pages + Markdown copies, hub, sitemap, llms.txt, llms-full.txt and facts written")


if __name__ == "__main__":
    main()
