var $ = function (id) { return document.getElementById(id); };
var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
var small = matchMedia("(max-width:640px)");
var quiet = false;   // the button in the menu: nothing moves by itself

// The wave starts at the beak's tip: where that is on the page, and for
// each piece it uncovers, when it gets there and which way it pushes.
(function () {
  if (still) return;
  var r = $("slot").getBoundingClientRect();
  var bx = r.left + r.width * %%BEAK_X%% / 100, by = r.top + r.height * %%BEAK_Y%% / 100;
  var root = document.documentElement.style;
  root.setProperty("--bx", bx + "px");
  root.setProperty("--by", by + "px");
  document.querySelectorAll(".rv").forEach(function (el) {
    var b = el.getBoundingClientRect();
    var dx = b.left + b.width / 2 - bx, dy = b.top + b.height / 2 - by, d = Math.hypot(dx, dy) || 1;
    // Below what shows: there when scrolled to, nothing to wait for.
    el.style.setProperty("--d", (b.top > innerHeight * 1.2 ? 0.5 : Math.min(d / 2400, 0.6)).toFixed(3) + "s");
    el.style.setProperty("--px", (dx / d * 16).toFixed(1) + "px");
    el.style.setProperty("--py", (dy / d * 16).toFixed(1) + "px");
  });
})();

// The bird. It lives by the heading; as the page is read it flies to what
// each part is about (`data-perch`: where its beak goes, in percent of that
// picture; `w`, how wide it is there, in pixels; `f`, which way it looks;
// `data-perch-s` on a phone), and to the button the film waits for.
// `Bird.go(perch)`, `Bird.peck(then)`.
var Bird = (function () {
  var slot = $("slot"), trip = $("trip"), bob = $("bob"), svg = slot.querySelector(".bird"), spark = $("spark");
  if (still) return null;
  var BX = %%BEAK_X%% / 100, BY = %%BEAK_Y%% / 100;
  var HOME = { home: true, el: slot };
  var now = { x: 0, y: 0, s: 1, f: 1, r: 0 }, at = HOME, raf = 0, lit = null, busy = 0;

  function beat(much) {
    if (much) svg.classList.add("beating");
    svg.style.transitionDuration = much ? ".2s" : "";   // up at once, down slowly
    svg.style.setProperty("--beat", much);
  }
  svg.addEventListener("transitionend", function (e) {
    if (e.propertyName === "--beat" && !+svg.style.getPropertyValue("--beat")) svg.classList.remove("beating");
  });
  function put(p) {
    now = p;
    trip.style.transform = "translate3d(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px,0) rotate(" + p.r.toFixed(2) + "deg) scale(" + (p.s * p.f).toFixed(4) + "," + p.s.toFixed(4) + ")";
  }
  // Where a perch is, as the way from home to it (home: nothing).
  function place(q) {
    if (q.home) return { x: 0, y: 0, s: 1, f: 1, r: 0 };
    var a = slot.getBoundingClientRect(), b = q.el.getBoundingClientRect();
    return {
      x: b.left + b.width * q.x / 100 - (a.left + a.width * BX),
      y: b.top + b.height * q.y / 100 - (a.top + a.height * BY),
      s: q.w / a.width, f: q.f, r: q.r || 0
    };
  }
  function light(q) {
    if (lit && lit !== q.el) lit.classList.remove("lit");
    lit = null;
    if (!q.home && q.el.classList.contains("shot")) {
      lit = q.el;
      lit.style.setProperty("--lx", q.x + "%");
      lit.style.setProperty("--ly", q.y + "%");
      lit.classList.add("lit");
    }
  }
  var ease = function (t) { return t < 0.22 ? 2.6 * t * t : 1 - 0.8742 * Math.pow((1 - t) / 0.78, 2.6); };
  function go(q, then) {
    if (q === at && !raf) { if (then) then(); return; }
    cancelAnimationFrame(raf);
    at = q;
    var a = { x: now.x, y: now.y, s: now.s, f: now.f < 0 ? -1 : 1, r: now.r }, b = place(q);
    // Left far behind: it comes in from the edge of what shows.
    var home = slot.getBoundingClientRect(), y0 = home.top + home.height * BY + a.y, m = 140;
    if (y0 < -m) a.y += -m - y0; else if (y0 > innerHeight + m) a.y -= y0 - innerHeight - m;
    var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    var ms = Math.max(620, Math.min(1250, 480 + d * 0.62)), t0 = performance.now();
    // Out along a curve, a little above the straight way; it looks where it goes.
    var way = Math.abs(dx) > 30 ? (dx > 0 ? 1 : -1) : b.f, up = Math.min(120, d * 0.16);
    trip.style.setProperty("--away", q.home ? 0 : 1);
    trip.style.willChange = "transform";
    beat(1);
    light({ home: true });
    raf = requestAnimationFrame(function step(t) {
      var k = Math.min(1, (t - t0) / ms), e = ease(k), bend = Math.sin(Math.PI * e);
      // It turns as it leaves and, if it has to look the other way, as it arrives.
      var f = k < 0.16 ? a.f + (way - a.f) * k / 0.16 : k > 0.74 ? way + (b.f - way) * (k - 0.74) / 0.26 : way;
      if (Math.abs(f) < 0.06) f = f < 0 ? -0.06 : 0.06;
      // Thrown forward while it is fast, back as it brakes.
      var lean = k < 0.5 ? 15 * Math.sin(Math.PI * k / 0.5) : -12 * Math.sin(Math.PI * (k - 0.5) / 0.5);
      put({
        x: a.x + dx * e, y: a.y + dy * e - up * bend * (1 - k * 0.4),
        s: a.s + (b.s - a.s) * e, f: f, r: a.r * (1 - e) + b.r * e + lean * (f < 0 ? -1 : 1)
      });
      if (k < 1) { raf = requestAnimationFrame(step); return; }
      raf = 0;
      put(b);
      trip.style.willChange = "";
      light(q);
      beat(q.home ? 0 : 0.55);
      clearTimeout(busy);
      busy = setTimeout(function () { if (!raf) beat(0); }, 900);
      if (then) then();
    });
  }
  // A short lunge of the beak, and the flash at its tip.
  function peck(then) {
    if (quiet) { if (then) then(); return; }
    beat(1);
    bob.animate([
      { translate: "0 0", rotate: "0deg" }, { translate: "-9% -5%", rotate: "-7deg", offset: 0.42, easing: "cubic-bezier(.6,0,.9,.4)" },
      { translate: "3% 1.5%", rotate: "2deg", offset: 0.62 }, { translate: "0 0", rotate: "0deg" }
    ], { duration: 560, easing: "ease-out" });
    setTimeout(function () {
      // The entrance's own flash, again.
      spark.style.display = "none"; void spark.offsetWidth;
      spark.classList.add("again"); spark.style.display = "";
      if (then) then();
    }, 320);
    setTimeout(function () { beat(0); }, 900);
  }
  addEventListener("resize", function () { if (!raf) put(place(at.of ? perchOf(at.of) : at)); });

  // Which perch: the one nearest the middle of what shows; home while its
  // place shows. The film takes it when it asks (`call`), and lets it go.
  var called = null;
  function perchOf(el) {
    var p = JSON.parse((small.matches && el.dataset.perchS) || el.dataset.perch);
    p.el = el; p.of = el;
    // Beside the figure, however wide it is.
    if (p.far) {
      var fig = $("fig");
      if (el.contains(fig)) p.x = (fig.getBoundingClientRect().right - el.getBoundingClientRect().left + 22) / el.offsetWidth * 100;
    }
    return p;
  }
  var perches = [].slice.call(document.querySelectorAll("[data-perch]"));
  function want() {
    if (called) return called;
    var h = slot.getBoundingClientRect();
    if (h.bottom - h.height * 0.45 > 0) return HOME;
    var best = null, far = innerHeight * 0.42;
    perches.forEach(function (el) {
      var p = perchOf(el), b = el.getBoundingClientRect(), y = Math.abs(b.top + b.height * p.y / 100 - innerHeight / 2);
      if (y < far) { far = y; best = p; }
    });
    return best;
  }
  function look() {
    if (quiet) return;
    var q = want();
    // Nothing of its own here and the film no longer needs it: away, up the page.
    if (!q && at.key) q = HOME;
    if (!q || (q.el === at.el && !!q.home === !!at.home && q.key === at.key)) return;
    go(q, q.then);
  }
  var idle = 0;
  addEventListener("scroll", function () { clearTimeout(idle); idle = setTimeout(look, 110); }, { passive: true });

  // At home, a flutter now and then.
  (function later() {
    setTimeout(function () {
      if (!raf && !quiet && !document.hidden) { beat(0.5 + Math.random() * 0.4); setTimeout(function () { if (!raf) beat(0); }, 350 + Math.random() * 400); }
      later();
    }, 4000 + Math.random() * 7000);
  })();
  return {
    peck: peck,
    call: function (q) { called = q; look(); },
    free: function () { called = null; look(); },
    on: function (el) { return at.el === el && !raf; },
    // Still, at home; or back to where it was needed.
    pause: function () {
      if (!quiet) return look();
      cancelAnimationFrame(raf);
      raf = 0;
      at = HOME;
      put(place(HOME));
      trip.style.setProperty("--away", 0);
      light(HOME);
      beat(0);
    }
  };
})();

// The film and its steps. It plays while it is in sight; the round button
// holds it. Where the agent asks, it waits: for a click on the card's own
// buttons, or for the bird. Still, with the browser's controls, for those
// who ask for less motion.
var Film = (function () {
  var box = $("film"), v = $("demo"), dv = $("deny"), ans = $("answers"), tog = $("toggle");
  var ASK = +box.dataset.ask, GO = +box.dataset.go, END = +box.dataset.end;
  var list = $("chaps"), now = $("now"), items = [].slice.call(list.children), starts = items.map(function (li) { return +li.dataset.t; });
  var cur = -1, held = false, seen = false, asking = false, answered = false, denied = false, raf = 0, wait = 0;

  function paint() {
    var t = v.currentTime;
    items.forEach(function (li, i) {
      var s = starts[i], e = i + 1 < starts.length ? starts[i + 1] : END;
      li.style.setProperty("--p", asking && i === 2 ? 1 : Math.max(0, Math.min(1, (t - s) / (e - s))).toFixed(3));
      if (t >= s - 0.02 && t < e - 0.02 && i !== cur) {
        if (cur >= 0) { items[cur].classList.remove("on"); items[cur].firstChild.removeAttribute("aria-current"); }
        cur = i;
        li.classList.add("on");
        li.firstChild.setAttribute("aria-current", "step");
        now.textContent = li.querySelector("span").firstChild.textContent + (i === 2 && !still ? li.querySelector(".yours").textContent : "");
      }
    });
    items[2].classList.toggle("asks", asking);
  }
  function play() { if (!held && seen && !asking && !denied) v.play().catch(function () {}); }
  function ask() {
    asking = true;
    v.pause();
    ans.hidden = false;
    paint();
    call();
  }
  // The bird goes to Allow and, if nobody has answered, answers. Only while
  // the film is in sight and not held.
  function call() {
    if (!Bird || !asking || held || !seen) return;
    var phone = small.matches;
    Bird.call({
      el: box, key: "ask", x: phone ? 17.5 : 59.7, y: 81.2, w: phone ? 92 : 150, f: phone ? -1 : 1, r: phone ? -40 : 0,
      then: function () {
        clearTimeout(wait);
        wait = setTimeout(function () { if (asking && !held && seen && !ans.contains(document.activeElement)) Bird.peck(function () { answer("allow"); }); }, 3600);
      }
    });
  }
  function hush() { clearTimeout(wait); if (Bird) Bird.free(); }
  function answer(a) {
    if (!asking) return;
    var had = ans.contains(document.activeElement);
    asking = false;
    ans.hidden = true;
    clearTimeout(wait);
    if (had) tog.focus({ preventScroll: true });
    if (a === "deny") {
      denied = true;
      dv.currentTime = 0;
      dv.play().then(function () { box.classList.add("denied"); }).catch(back);
      setTimeout(hush, 500);
      paint();
      return;
    }
    answered = true;
    v.currentTime = GO;
    held = false;
    play();
    setTimeout(hush, 700);
  }
  // Denied, read, and the question again.
  function back() { box.classList.remove("denied"); denied = false; if (v.currentTime >= ASK - 0.3) ask(); }
  dv.addEventListener("ended", function () { setTimeout(function () { if (denied) back(); }, 4200); });
  ans.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) answer(b.dataset.a); });

  function seek(t) {
    clearTimeout(wait);
    if (asking) { asking = false; ans.hidden = true; if (Bird) Bird.free(); }
    if (denied) { denied = false; box.classList.remove("denied"); dv.pause(); }
    answered = t > ASK;
    v.currentTime = t;
    held = false;
    paint();
  }
  items.forEach(function (li, i) {
    var b = li.firstChild;
    b.disabled = false;
    b.addEventListener("click", function () {
      if (still) { v.currentTime = starts[i] + 0.05; return; }
      seen = true;
      seek(i === 2 ? ASK - 0.05 : starts[i] + 0.04);
      play();
    });
  });
  v.addEventListener("seeked", paint);
  v.addEventListener("timeupdate", paint);
  if (still) { paint(); return null; }

  v.controls = false;
  function step() {
    raf = 0;
    if (v.paused) return;
    if (!answered && v.currentTime >= ASK) return ask();
    paint();
    raf = requestAnimationFrame(step);
  }
  v.addEventListener("play", function () { if (!raf) raf = requestAnimationFrame(step); mark(); });
  v.addEventListener("pause", mark);
  v.addEventListener("ended", function () {
    // Read, and from the start again.
    setTimeout(function () { if (v.ended && !held) { answered = false; v.currentTime = 0; play(); } }, 1200);
  });
  tog.hidden = false;
  tog.addEventListener("click", function () { hold(!held); });
  function hold(on) {
    held = on;
    if (held) { v.pause(); dv.pause(); hush(); }
    else if (denied) dv.play();
    else if (asking) call();
    else play();
    mark();
  }
  function mark() {
    tog.classList.toggle("paused", held);
    tog.setAttribute("aria-label", held ? "Play the film" : "Pause the film");
  }
  new IntersectionObserver(function (es) {
    seen = es[es.length - 1].isIntersecting;
    if (seen) { if (asking) call(); else play(); }
    else { v.pause(); hush(); }
  }, { threshold: 0.3 }).observe(box);
  paint();
  return { hold: hold };
})();

// Everything that moves by itself, stopped and started again.
(function () {
  if (still) return;
  var b = $("hush");
  b.hidden = false;
  b.addEventListener("click", function () {
    quiet = !quiet;
    document.documentElement.classList.toggle("is-paused", quiet);
    b.title = quiet ? "Play the animation" : "Pause the animation";
    b.setAttribute("aria-label", b.title);
    Bird.pause();
    Film.hold(quiet);
  });
})();

// The two Macs: allowed on one, answered on both. Asked again once out of sight.
(function () {
  var box = $("pair"), here = $("here"), b = $("allow"), said = $("said"), asks = said.textContent;
  function done(on) {
    box.classList.toggle("done", on);
    b.hidden = on;
    said.textContent = on ? "Answered here, done there. Nothing left the Mac Studio." : asks;
  }
  b.hidden = false;
  b.addEventListener("click", function () {
    var had = document.activeElement === b;
    if (Bird && Bird.on(here)) Bird.peck();
    done(true);
    if (had) said.focus({ preventScroll: true });
  });
  new IntersectionObserver(function (es) {
    if (!es[es.length - 1].isIntersecting && box.classList.contains("done")) done(false);
  }).observe(box);
})();

// The commands, to the clipboard.
(function () {
  var b = $("copy");
  if (!b || !navigator.clipboard) return;
  b.hidden = false;
  b.addEventListener("click", function () {
    navigator.clipboard.writeText(b.dataset.copy).then(function () {
      b.textContent = "Copied";
      setTimeout(function () { b.textContent = "Copy"; }, 1600);
    });
  });
})();
