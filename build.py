#!/usr/bin/env python3
"""Builds the site: index.html, legal.html, llms.txt and favicon.svg, from src/ (the
two pages, the styles and scripts, which go inside them) and the logo's traced
shapes (src/shapes.json, a copy of Arin's packaging/logo/shapes.json: the bird alone, without the code symbols it once had on its wings). The bird is drawn in parts — body, tail, the
back wing, the front wing's three feathers — so the page can flap them.

    python3 build.py              the site
    python3 build.py --preview    preview.html too: the front page as it will be
                                  with a download (not in the repository)
"""
import base64, hashlib, json, math, os, re, sys

here = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(here, "src", "shapes.json")))

# The bird's outlines (shapes.json's "bird", in its order), by part.
PARTS = {
    "BODY": [2, 4, 5],  # its outline, its eye, the line of its neck
    "TAIL": [7],
    "WING_BACK": [0],
    "FEATHER_1": [1],
    "FEATHER_2": [3],
    "FEATHER_3": [6],
}


def path(loop):
    """A closed outline through `loop`'s points: curves, with corners (a
    turn past 55 degrees) kept sharp. As Arin's packaging/logo/logo.py."""
    n = len(loop)

    def unit(a, b):
        dx, dy = b[0] - a[0], b[1] - a[1]
        l = math.hypot(dx, dy) or 1e-9
        return dx / l, dy / l

    tin, tout = [], []
    for i in range(n):
        p, q, r = loop[i - 1], loop[i], loop[(i + 1) % n]
        a, b = unit(p, q), unit(q, r)
        if a[0] * b[0] + a[1] * b[1] < math.cos(math.radians(55)):
            tin.append(a); tout.append(b)
        else:
            t = unit(p, r)
            tin.append(t); tout.append(t)
    d = [f"M{loop[0][0]:.1f} {loop[0][1]:.1f}"]
    for i in range(n):
        p, q = loop[i], loop[(i + 1) % n]
        k = math.hypot(q[0] - p[0], q[1] - p[1]) / 3
        j = (i + 1) % n
        c1 = (p[0] + tout[i][0] * k, p[1] + tout[i][1] * k)
        c2 = (q[0] - tin[j][0] * k, q[1] - tin[j][1] * k)
        d.append(f"C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {q[0]:.1f} {q[1]:.1f}")
    return "".join(d) + "Z"


def stops(g):
    cols = [c for c in g["colors"] if c]
    return "".join(f'<stop offset="{i / (len(cols) - 1):.2f}" stop-color="{c}"/>' for i, c in enumerate(cols))


def gradient(name, g):
    return (f'<linearGradient id="{name}" gradientUnits="userSpaceOnUse" x1="{g["x1"]}" y1="{g["y1"]}" '
            f'x2="{g["x2"]}" y2="{g["y2"]}">{stops(g)}</linearGradient>')


used = sorted(i for part in PARTS.values() for i in part)
assert used == list(range(len(S["bird"]))), "every outline of the bird in one part, once"

fill = {name: " ".join(path(S["bird"][i]) for i in loops) for name, loops in PARTS.items()}
fill["WORD"] = open(os.path.join(here, "src", "name.path")).read().strip()  # the name, in outlines
fill["BIRD_GRADIENT"] = gradient("bg", S["bird_gradient"])
# The beak's tip, where the flash is: in percent of the bird's box.
VB = (270, 180, 760, 640)
tip = max(S["bird"][PARTS["BODY"][0]], key=lambda p: p[0])
fill["BEAK_X"] = f"{(tip[0] - VB[0]) / VB[2] * 100:.2f}"
fill["BEAK_Y"] = f"{(tip[1] - VB[1]) / VB[3] * 100:.2f}"

# Where each step of the film starts, in seconds (they come from its recording).
FILM = {"T_FOLLOW": 2.95, "T_ASK": 10.78, "T_GO": 11.53, "T_REVIEW": 16.53, "T_COMMIT": 22.23, "T_END": 26.97}


def src(name):
    return open(os.path.join(here, "src", name)).read()


# Whether Arin's repository is public. False: the pages say it is coming soon and
# send nobody to its code, which would answer 404.
OPEN = False

# The signed download, once the repository is open. None: the page says how to
# build Arin from source. To offer it: {"version": "0.1.0", "url": "https://…/Arin-0.1.0.dmg",
# "size": "11 MB", "sha256": "…"}
RELEASE = None
assert OPEN or not RELEASE, "a download needs its source: open the repository first"

SAMPLE = {"version": "0.1.0", "url": "#get", "size": "00 MB", "sha256": "0" * 64}


def hashes(html, tag):
    """What the page's own <script> or <style> are, for its policy: nothing else runs or paints."""
    inside = re.findall(rf"<{tag}>(.*?)</{tag}>", html, re.S)
    return " ".join("'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'" for s in inside)


def choose(text, release, is_open):
    """<!--if open-->…<!--else open-->…<!--end open-->, and the same with "release"
    (the else may be missing). A mark alone on its line leaves no empty line."""
    text = re.sub(r"(?m)^(<!--(?:if|else|end) (?:open|release)-->)\n", r"\1", text)
    for name, yes in (("open", is_open), ("release", release)):
        text = re.sub(rf"<!--if {name}-->(.*?)(?:<!--else {name}-->(.*?))?<!--end {name}-->",
                      lambda m: m[1] if yes else m[2] or "", text, flags=re.S)
    assert not re.search(r"<!--(if|else|end) ", text), "a condition without its pair"
    return text


def page(name, css, release, is_open, here=""):
    html = src(name).replace("%%FOOTER%%", src("footer.html").rstrip("\n")).replace("%%HERE%%", here)
    html = html.replace("%%CSS%%", "".join(src(c) for c in css)).replace("%%JS%%", src("page.js")).replace("%%MENU_JS%%", src("menu.js"))
    html = choose(html, release, is_open)
    f = dict(fill, DOWNLOADS_TOO=", its downloads" if release else "", RELEASE_LD="")
    if release:
        f.update({"RELEASE_" + k.upper(): v for k, v in release.items()})
        f["RELEASE_LD"] = f'"softwareVersion":"{release["version"]}","downloadUrl":"{release["url"]}",'
    html = re.sub(r"%%([A-Z][A-Z_0-9]*)%%", lambda m: m[0] if m[1] == "CSP" else f[m[1]], html)
    policy = (f"default-src 'none'; img-src 'self'; media-src 'self'; style-src {hashes(html, 'style')}; "
              f"script-src {hashes(html, 'script')}; base-uri 'none'; form-action 'none'")
    return html.replace("%%CSP%%", f'<meta http-equiv="Content-Security-Policy" content="{policy}">')


def write(name, html):
    assert "%%" not in re.sub(r"\d%%", "", html), "a placeholder left in " + name
    open(os.path.join(here, name), "w").write(html)
    return f"{name} {len(html) // 1024} KB"


fill.update({k: str(v) for k, v in FILM.items()})
FRONT = ["page.css", "bird.css", "small.css"]
made = [write("index.html", page("template.html", FRONT, RELEASE, OPEN)),
        write("legal.html", page("legal.html", ["page.css", "small.css", "legal.css"], RELEASE, OPEN, ' aria-current="page"')),
        write("llms.txt", choose(src("llms.txt"), RELEASE, OPEN))]
if "--preview" in sys.argv:
    made.append(write("preview.html", page("template.html", FRONT, RELEASE or SAMPLE, True)))

# The tab's icon: the bird on the app icon's square, no glow.
whole = " ".join(path(l) for l in S["bird"])
k = 0.92
favicon = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs>' + gradient("b", S["bird_gradient"]) +
    '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A1320"/><stop offset="1" stop-color="#03060B"/></linearGradient></defs>'
    '<rect x="40" y="40" width="944" height="944" rx="212" fill="url(#s)"/>'
    f'<g transform="translate({512 - 647 * k * 1.12:.1f} {512 - 500 * k * 1.12:.1f}) scale({k * 1.12:.3f})"><path d="{whole}" fill="url(#b)" fill-rule="evenodd"/></g></svg>\n'
)
open(os.path.join(here, "favicon.svg"), "w").write(favicon)
print(" · ".join(made + [f"favicon.svg {len(favicon) // 1024} KB"]))
