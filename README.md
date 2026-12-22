# arin.sh

The site of Arin, an editor for working with coding agents: static pages, no
dependencies, nothing fetched from elsewhere.

```
index.html, legal.html,   built: do not edit by hand
    llms.txt, favicon.svg
build.py                  builds them from src/
src/template.html         the front page's markup and text
src/legal.html, legal.css the legal page
src/footer.html, menu.js  what both have
src/llms.txt              the site in plain text, for language models
src/page.css, bird.css,   its styles: the page, the bird (its wings and how it
    small.css             comes in), and small screens and less motion
src/page.js               the bird's flights, the film, the two machines, the pause button
src/shapes.json           the bird's outlines (a copy of Arin's packaging/logo/shapes.json)
src/name.path             the name as it is drawn, "arin" in small letters: Outfit
                          (SIL Open Font License) at weight 500, in outlines.
                          White: the bird is the only light. In text it is Arin
img/arin.mp4, deny.mp4    the film, and what follows when the visitor says Deny
img/*-phone.*             the same for phones: the agents' side bar alone
img/here*, there*.avif    a conversation on two machines, before and after the answer
img/*.avif                other pictures of Arin
.well-known/security.txt  how to report a security problem
404.html, robots.txt, sitemap.xml, og.png, favicon.ico, apple-touch-icon.png
CNAME, .nojekyll          for GitHub Pages
```

## Change it

Edit what is in `src/`, run `python3 build.py`, and open the page through a
local server (its addresses start at the root).

## When Arin's repository opens

`OPEN` in `build.py` is `False`: the pages say that Arin is coming soon and do
not link to its code. Set it to `True` and they say how to build it, with links
to the code, its guide, its issues and its licence. In `src/`, what changes goes
between `<!--if open-->`, `<!--else open-->` and `<!--end open-->`.

## Offer a download

With the repository open, `RELEASE` is `None`: the page says how to build Arin. Give it the
version, address, size and SHA-256 of a signed and notarized download and the
front page offers it first, in its heading and in *Get Arin*, and the legal page
and the JSON-LD say so. `python3 build.py --preview` builds `preview.html`, how
that will look, without touching the rest. Change `src/llms.txt` by hand.

## The film

A turn recorded from Arin itself, with an invented project and a scripted
agent: no account, nothing sent anywhere. It stops where the agent asks for
permission. The card's buttons are real buttons over the film (`.answers` in
`page.css`), and if nobody answers in a few seconds the bird does. When the
film changes, change the times of its steps (`FILM` in `build.py`) and, if the
card moved, the buttons' places.

## The bird

It lives by the heading and flies to what is being read. Each place it goes to
says so in the markup, in `data-perch` (`data-perch-s` on a phone): `x` and `y`,
where its beak goes, in percent of that picture; `w`, how wide it is there, in
pixels; `f`, which way it looks (1 right, -1 left); `r`, how much it leans.
With *Reduce motion* it stays where it is and the film waits to be played.

## What moves

The button at the end of the menu stops everything that moves by itself: the
bird goes home and stays, and the film is held. It is not remembered: the site
stores nothing on the visitor's device.

## What the page may load

Each page carries a policy (`Content-Security-Policy`) that `build.py` writes
with the hashes of its own scripts and styles: nothing else runs, and nothing is
fetched from elsewhere. A style or script added by hand to a built page does not
work. The addresses in `legal.html` go between `<!--email_off-->` marks so that
Cloudflare does not rewrite them with a script of its own, which could not run.

## Facts to keep true

`legal.html` says what Arin connects to and when. When Arin connects to
something new, or the site loads or stores something, change it first. The
company's details are also in longrain.io's `legal.html`: change both.

`security.txt` has an expiry date, as its standard asks (RFC 9116). Renew it
before December 2027.

The memory figures were measured on December 22, 2026, on one Mac, a minute
after opening Arin's own source: Arin 0.1.0, 24 MB; VS Code 1.151 with a new
profile and no extensions, 749 MB in 8 processes. They are on the page and in
`src/llms.txt`. Measure both again before changing either.

"Arin" alone is also ARIN, the American Registry for Internet Numbers: in
titles and descriptions, say each time that it is an editor. It is not for the Mac
alone: it runs on macOS today, and Linux and Windows are on the way.
