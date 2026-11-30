(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var scenes = Array.prototype.slice.call(document.querySelectorAll("[data-scene]"));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".rail nav a[data-nav]"));
  var progressBar = document.querySelector(".progress > span");

  function chapterOf(el) {
    return el && el.getAttribute("data-chapter");
  }

  function setCurrentChapter(id) {
    navLinks.forEach(function (a) {
      var on = a.getAttribute("data-nav") === id;
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  if ("IntersectionObserver" in window) {
    var revealObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            revealObs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -8% 0px" }
    );
    document.querySelectorAll(".reveal").forEach(function (el) {
      if (reduce) el.classList.add("in");
      else revealObs.observe(el);
    });

    var sceneObs = new IntersectionObserver(
      function (entries) {
        var visible = entries
          .filter(function (e) { return e.isIntersecting; })
          .sort(function (a, b) { return b.intersectionRatio - a.intersectionRatio; });
        if (!visible.length) return;
        var ch = chapterOf(visible[0].target);
        if (ch) setCurrentChapter(ch);
      },
      { threshold: [0.25, 0.45, 0.6], rootMargin: "-10% 0px -35% 0px" }
    );
    scenes.forEach(function (s) { sceneObs.observe(s); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  function onScroll() {
    if (!progressBar) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    var p = max > 0 ? (doc.scrollTop || document.body.scrollTop) / max : 0;
    progressBar.style.width = (p * 100).toFixed(2) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function currentSceneIndex() {
    var mid = window.scrollY + window.innerHeight * 0.35;
    var idx = 0;
    scenes.forEach(function (s, i) {
      if (s.offsetTop <= mid) idx = i;
    });
    return idx;
  }

  function goToScene(i, ev) {
    if (i < 0 || i >= scenes.length) return;
    var el = scenes[i];
    if (reduce || (ev && ev.shiftKey)) {
      el.scrollIntoView();
    } else {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON" || e.target.isContentEditable) return;
    if (e.target.closest && e.target.closest("[data-own-keys]")) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "PageDown" || e.key === "j") {
      e.preventDefault();
      goToScene(Math.min(scenes.length - 1, currentSceneIndex() + 1), e);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "PageUp" || e.key === "k") {
      e.preventDefault();
      goToScene(Math.max(0, currentSceneIndex() - 1), e);
    } else if (e.key === "Home") {
      e.preventDefault();
      goToScene(0, e);
    } else if (e.key === "End") {
      e.preventDefault();
      goToScene(scenes.length - 1, e);
    } else if (e.key >= "1" && e.key <= "5") {
      var target = document.getElementById("ch0" + e.key);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      }
    } else if (e.key === "0") {
      var cover = document.getElementById("cover");
      if (cover) {
        e.preventDefault();
        cover.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      }
    }
  });

  function setupTabs(rootSelector, btnSelector) {
    document.querySelectorAll(rootSelector).forEach(function (root) {
      var btns = Array.prototype.slice.call(root.querySelectorAll(btnSelector));
      if (!btns.length) return;
      btns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("aria-controls");
          btns.forEach(function (b) {
            var on = b === btn;
            b.setAttribute("aria-selected", on ? "true" : "false");
            var panel = document.getElementById(b.getAttribute("aria-controls"));
            if (panel) {
              if (on) panel.removeAttribute("hidden");
              else panel.setAttribute("hidden", "");
            }
          });
          if (id && btn.closest(".years, .bars")) syncFinance(btn.getAttribute("data-year"));
        });
      });
    });
  }
  setupTabs(".tabset", '[role="tab"]');

  function setupCompeteVs() {
    var img = document.getElementById("compete-vs-img");
    var root = document.querySelector("#compete .tabset");
    if (!img || !root) return;
    var source = img.parentNode && img.parentNode.querySelector("source");
    var tabs = root.querySelectorAll('[role="tab"]');
    function apply(btn) {
      var src = btn.getAttribute("data-vs-src");
      var webp = btn.getAttribute("data-vs-webp");
      var alt = btn.getAttribute("data-vs-alt");
      if (webp && source) source.setAttribute("srcset", webp);
      if (src) img.setAttribute("src", src);
      if (alt) img.setAttribute("alt", alt);
    }
    tabs.forEach(function (btn) {
      btn.addEventListener("click", function () { apply(btn); });
    });
  }
  setupCompeteVs();

  function syncFinance(year) {
    document.querySelectorAll("[data-finance-year]").forEach(function (el) {
      var on = el.getAttribute("data-finance-year") === year;
      if (el.hasAttribute("role") && el.getAttribute("role") === "tab") {
        el.setAttribute("aria-selected", on ? "true" : "false");
      }
      el.classList.toggle("is-on", on);
      if (el.hasAttribute("aria-controls")) {
        el.setAttribute("aria-selected", on ? "true" : "false");
      }
    });
    document.querySelectorAll(".year-panel").forEach(function (p) {
      var on = p.getAttribute("data-year") === year;
      if (on) p.removeAttribute("hidden");
      else p.setAttribute("hidden", "");
    });
  }
  document.querySelectorAll("[data-finance-year]").forEach(function (el) {
    el.addEventListener("click", function () {
      syncFinance(el.getAttribute("data-finance-year"));
    });
  });

  /* count-up for marked numbers */
  function animateValue(el) {
    if (reduce || el.dataset.done) {
      el.textContent = el.getAttribute("data-final");
      return;
    }
    el.dataset.done = "1";
    var final = el.getAttribute("data-final");
    var num = parseFloat(el.getAttribute("data-count"));
    if (!isFinite(num)) {
      el.textContent = final;
      return;
    }
    var prefix = el.getAttribute("data-prefix") || "";
    var suffix = el.getAttribute("data-suffix") || "";
    var dur = 1100;
    var start = performance.now();
    function tick(now) {
      var t = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      var cur = Math.round(num * eased);
      el.textContent = prefix + cur + suffix;
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = final;
    }
    requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window) {
    var numObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          animateValue(e.target);
          numObs.unobserve(e.target);
        }
      });
    }, { threshold: 0.4 });
    document.querySelectorAll("[data-final]").forEach(function (el) { numObs.observe(el); });
  } else {
    document.querySelectorAll("[data-final]").forEach(function (el) { el.textContent = el.getAttribute("data-final"); });
  }

  /* lightbox for product bands */
  var box = document.getElementById("lightbox");
  var boxImg = box ? box.querySelector("img") : null;
  document.querySelectorAll("[data-full]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!box || !boxImg) return;
      boxImg.src = btn.getAttribute("data-full");
      boxImg.alt = btn.getAttribute("data-alt") || "";
      box.classList.toggle("tall", btn.hasAttribute("data-tall"));
      box.scrollTop = 0;
      box.classList.add("open");
      var closeBtn = box.querySelector(".lightbox-close");
      if (closeBtn) closeBtn.focus();
    });
  });
  function closeBox() {
    if (!box) return;
    box.classList.remove("open");
    var lv = box.querySelector(".lightbox-video");
    if (lv) {
      lv.pause();
      lv.removeAttribute("src");
      lv.load();
      lv.setAttribute("hidden", "");
    }
    var li = box.querySelector("img");
    if (li) li.removeAttribute("hidden");
  }
  if (box) {
    box.addEventListener("click", function (e) {
      if (e.target === box || e.target.classList.contains("lightbox-close")) closeBox();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeBox();
    });
  }

  /* click-to-reveal: maslow ladder, solution layers, A+B+C */
  function setupFold(root, itemSel, btnSel) {
    if (!root) return;
    var items = Array.prototype.slice.call(root.querySelectorAll(itemSel));
    items.forEach(function (item) {
      var btn = item.querySelector(btnSel);
      if (!btn) return;
      btn.addEventListener("click", function () {
        var wasOpen = item.classList.contains("is-open");
        items.forEach(function (other) {
          other.classList.remove("is-open");
          var b = other.querySelector(btnSel);
          if (b) b.setAttribute("aria-expanded", "false");
        });
        if (!wasOpen) {
          item.classList.add("is-open");
          btn.setAttribute("aria-expanded", "true");
        }
      });
    });
  }
  setupFold(document.querySelector(".ladder"), "li", ".ladder-btn");
  document.querySelectorAll(".solution-layers, .abc-layers").forEach(function (root) {
    setupFold(root, ".layer", ".layer-btn");
  });

  /* 官方详情页：段落跳转 */
  document.querySelectorAll(".detail-exhibit").forEach(function (ex) {
    var sc = ex.querySelector(".detail-scroll");
    var chips = Array.prototype.slice.call(ex.querySelectorAll(".detail-chip"));
    if (!sc) return;
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var t = document.getElementById(chip.getAttribute("data-jump"));
        if (!t) return;
        sc.scrollTo({ top: t.offsetTop, behavior: reduce ? "auto" : "smooth" });
      });
    });
    var marks = chips.map(function (c) { return document.getElementById(c.getAttribute("data-jump")); });
    sc.addEventListener("scroll", function () {
      var y = sc.scrollTop + 40, cur = -1;
      marks.forEach(function (m, i) { if (m && m.offsetTop <= y) cur = i; });
      chips.forEach(function (c, i) {
        if (i === cur) c.setAttribute("aria-current", "true"); else c.removeAttribute("aria-current");
      });
    }, { passive: true });
  });

  /* 产品实物：coverflow */
  document.querySelectorAll(".coverflow").forEach(function (root) {
    var track = root.querySelector(".cf-track");
    var orig = Array.prototype.slice.call(root.querySelectorAll(".cf-item"));
    var chips = Array.prototype.slice.call(root.querySelectorAll(".cf-chip"));
    var prev = root.querySelector(".cf-prev"), next = root.querySelector(".cf-next");
    var outI = root.querySelector(".cf-i"), outCat = root.querySelector(".cf-cat"), outCap = root.querySelector(".cf-caption");
    var playBtn = root.querySelector(".cf-play");
    var box = document.getElementById("lightbox");
    if (!track || !orig.length) return;
    var n = orig.length;
    var before = document.createDocumentFragment();
    var after = document.createDocumentFragment();
    orig.forEach(function (it) {
      var a = it.cloneNode(true), b = it.cloneNode(true);
      a.setAttribute("data-clone", "1");
      b.setAttribute("data-clone", "1");
      var ca = a.querySelector(".cf-card"), cb = b.querySelector(".cf-card");
      if (ca) ca.tabIndex = -1;
      if (cb) cb.tabIndex = -1;
      before.appendChild(a);
      after.appendChild(b);
    });
    track.insertBefore(before, track.firstChild);
    track.appendChild(after);
    var items = Array.prototype.slice.call(root.querySelectorAll(".cf-item"));
    /* Do not use native loading=lazy here: iOS often skips it inside a cloned horizontal scroller.
       Only hydrate the visible card and a small window around it. */
    var HYDRATE_WINDOW = 3;
    function hydrateImg(img) {
      if (!img || img.dataset.hydrated === "1") return;
      var source = img.parentNode && img.parentNode.querySelector("source");
      var srcset = source && source.getAttribute("data-srcset");
      var src = img.getAttribute("data-src");
      if (srcset && source) source.setAttribute("srcset", srcset);
      if (src) img.setAttribute("src", src);
      img.dataset.hydrated = "1";
    }
    function hydrateVideo(v) {
      if (!v || v.dataset.hydrated === "1") return;
      var poster = v.getAttribute("data-poster") || v.getAttribute("data-poster-jpg");
      if (poster) v.setAttribute("poster", poster);
      var src = v.getAttribute("data-video-src");
      if (src && !v.querySelector("source")) {
        var s = document.createElement("source");
        s.src = src;
        s.type = "video/mp4";
        v.appendChild(s);
        try { v.load(); } catch (err) {}
      }
      v.dataset.hydrated = "1";
    }
    function hydrateAround(center) {
      if (center < 0) return;
      if (!visible) return;
      for (var i = center - HYDRATE_WINDOW; i <= center + HYDRATE_WINDOW; i++) {
        if (i < 0 || i >= items.length) continue;
        var it = items[i];
        var img = it.querySelector("img");
        if (img) hydrateImg(img);
        var vid = it.querySelector("video");
        if (vid) hydrateVideo(vid);
      }
    }
    var cur = -1, raf = 0, jumping = false;
    var autoOn = !reduce, visible = false, held = false, userPaused = false;
    var tickTimer = 0, resumeTimer = 0;
    var INTERVAL = 2800, RESUME = 3000;

    function pad(x) { return (x < 10 ? "0" : "") + x; }
    function centerOf(el) { return el.offsetLeft + el.offsetWidth / 2; }
    function logical(p) { return ((p % n) + n) % n; }
    function boxOpen() { return box && box.classList.contains("open"); }

    function syncNfcVideos() {
      if (!root.classList.contains("nfc-flow")) return;
      var mid = track.scrollLeft + track.clientWidth / 2;
      var w = (items[n] && items[n].offsetWidth) || items[0].offsetWidth || 1;
      var allow = !reduce && visible && !document.hidden && !boxOpen();
      items.forEach(function (it) {
        var v = it.querySelector("video");
        if (!v) return;
        var d = Math.abs((centerOf(it) - mid) / w);
        if (allow && d < 1.15) {
          v.muted = true;
          v.playsInline = true;
          if (v.paused) {
            var p = v.play();
            if (p && p.catch) p.catch(function () {});
          }
        } else if (!v.paused) {
          v.pause();
        }
      });
    }

    function go(p, instant) {
      if (p < 0 || p >= items.length) return;
      var it = items[p];
      var left = centerOf(it) - track.clientWidth / 2;
      if (instant || reduce) {
        jumping = true;
        track.classList.add("jumping");
        track.scrollLeft = left;
        track.classList.remove("jumping");
        jumping = false;
        update();
      } else {
        track.scrollTo({ left: left, behavior: "smooth" });
      }
    }

    function syncPlay() {
      if (!playBtn) return;
      var on = autoOn && !userPaused && !reduce;
      playBtn.setAttribute("aria-pressed", on ? "true" : "false");
      playBtn.setAttribute("aria-label", on ? "暂停自动播放" : "开始自动播放");
    }

    function canPlay() {
      return autoOn && !userPaused && !reduce && visible && !held && !document.hidden && !boxOpen();
    }

    function schedule() {
      clearTimeout(tickTimer);
      if (!canPlay()) return;
      tickTimer = setTimeout(function () {
        if (!canPlay()) return;
        go(cur + 1);
        schedule();
      }, INTERVAL);
    }

    function hold() {
      held = true;
      clearTimeout(resumeTimer);
      clearTimeout(tickTimer);
    }

    function release() {
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(function () {
        held = false;
        schedule();
      }, RESUME);
    }

    function bump() {
      hold();
      release();
    }

    function update() {
      raf = 0;
      var mid = track.scrollLeft + track.clientWidth / 2;
      var w = items[n].offsetWidth || items[0].offsetWidth || 1, best = 0, bestD = Infinity;
      items.forEach(function (it, i) {
        var d = (centerOf(it) - mid) / w, a = Math.min(Math.abs(d), 3);
        if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
        var card = it.firstElementChild;
        card.style.setProperty("--s", (1.06 - a * 0.17).toFixed(3));
        card.style.setProperty("--b", (a < 0.12 ? 0 : a * 2.6).toFixed(2) + "px");
        card.style.setProperty("--o", Math.max(0.18, 1 - a * 0.3).toFixed(3));
        it.style.zIndex = String(10 - Math.round(a * 3));
      });
      if (!jumping && bestD < 0.2) {
        if (best < n || best >= 2 * n) {
          jumping = true;
          var dest = best < n ? best + n : best - n;
          track.classList.add("dragging");
          go(dest, true);
          track.classList.remove("dragging");
          best = dest;
          jumping = false;
        }
      }
      if (best !== cur) {
        if (cur > -1 && items[cur]) {
          items[cur].classList.remove("is-center");
          items[cur].firstElementChild.removeAttribute("aria-current");
        }
        cur = best;
        var it = items[cur], card = it.firstElementChild;
        it.classList.add("is-center");
        card.setAttribute("aria-current", "true");
        var log = logical(cur);
        if (outI) outI.textContent = pad(log + 1);
        if (outCat) outCat.textContent = it.getAttribute("data-catname");
        if (outCap && !root.querySelector(".cf-link")) outCap.textContent = card.getAttribute("data-alt");
        var link = root.querySelector(".cf-link");
        if (link) {
          var href = card.getAttribute("data-href");
          if (href) {
            link.setAttribute("href", href);
            link.textContent = href;
            link.removeAttribute("hidden");
          } else {
            link.setAttribute("hidden", "");
          }
        }
        var cat = it.getAttribute("data-cat");
        chips.forEach(function (c) {
          if (c.getAttribute("data-cat") === cat) c.setAttribute("aria-current", "true");
          else c.removeAttribute("aria-current");
        });
      }
      hydrateAround(best);
      syncNfcVideos();
    }

    function req() { if (!raf) raf = requestAnimationFrame(update); }
    track.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", function () {
      if (cur > -1) go(n + logical(cur), true);
      req();
    });

    if (prev) prev.addEventListener("click", function () { bump(); go(cur - 1); });
    if (next) next.addEventListener("click", function () { bump(); go(cur + 1); });
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        bump();
        var cat = c.getAttribute("data-cat");
        for (var i = n; i < 2 * n; i++) if (items[i].getAttribute("data-cat") === cat) { go(i); break; }
      });
    });

    var moved = false;
    track.addEventListener("click", function (e) {
      var card = e.target.closest && e.target.closest(".cf-card");
      if (!card || !track.contains(card)) return;
      if (moved) { e.preventDefault(); return; }
      var it = card.closest(".cf-item");
      var i = items.indexOf(it);
      if (i < 0) return;
      if (logical(i) !== logical(cur)) { bump(); go(i); return; }
      bump();
      var img = box && box.querySelector("img");
      if (!box || !img) return;
      img.src = card.getAttribute("data-src");
      img.alt = card.getAttribute("data-alt") || "";
      var lv = box.querySelector(".lightbox-video");
      var vsrc = card.getAttribute("data-video");
      if (lv && vsrc && root.classList.contains("nfc-flow") && !reduce) {
        img.setAttribute("hidden", "");
        lv.poster = card.getAttribute("data-src") || "";
        lv.setAttribute("src", vsrc);
        lv.muted = true;
        lv.playsInline = true;
        lv.loop = true;
        lv.removeAttribute("hidden");
        var vp = lv.play();
        if (vp && vp.catch) vp.catch(function () {});
      } else if (lv) {
        lv.pause();
        lv.removeAttribute("src");
        lv.setAttribute("hidden", "");
        img.removeAttribute("hidden");
      }
      if (root.classList.contains("nfc-flow")) box.classList.add("tall");
      else box.classList.remove("tall");
      box.scrollTop = 0;
      box.classList.add("open");
      var cb = box.querySelector(".lightbox-close");
      if (cb) cb.focus();
      syncNfcVideos();
    });

    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); bump(); go(cur + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); bump(); go(cur - 1); }
      else if (e.key === "Home" && e.target === track) { e.preventDefault(); bump(); go(n); }
      else if (e.key === "End" && e.target === track) { e.preventDefault(); bump(); go(2 * n - 1); }
      else if ((e.key === " " || e.key === "Spacebar") && (e.target === track || e.target === playBtn)) {
        e.preventDefault();
        if (playBtn) playBtn.click();
      }
    });

    var wheelLock = 0;
    track.addEventListener("wheel", function (e) {
      var dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (!dx) return;
      e.preventDefault();
      var now = Date.now();
      if (now - wheelLock < 380 || Math.abs(dx) < 4) return;
      wheelLock = now;
      bump();
      go(cur + (dx > 0 ? 1 : -1));
    }, { passive: false });

    var down = false, sx = 0, sl = 0;
    track.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      hold();
      down = true; moved = false; sx = e.clientX; sl = track.scrollLeft;
    });
    window.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; track.classList.add("dragging"); }
      if (moved) track.scrollLeft = sl - dx;
    });
    window.addEventListener("pointerup", function () {
      if (!down) return;
      down = false;
      if (moved) {
        track.classList.remove("dragging");
        update();
        go(cur);
        setTimeout(function () { moved = false; }, 0);
      }
      release();
    });

    /* 悬停或聚焦时不再暂停，避免看轮播时被鼠标停住；拖动、按键、按钮和放大图仍会暂停。 */

    if (playBtn) {
      if (reduce) playBtn.hidden = true;
      playBtn.addEventListener("click", function () {
        userPaused = !userPaused;
        if (userPaused) { clearTimeout(tickTimer); clearTimeout(resumeTimer); }
        else { held = false; schedule(); }
        syncPlay();
      });
    }

    var stage = root.querySelector(".cf-stage") || root;
    function stageInView() {
      var r = stage.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight;
      return Math.min(r.bottom, vh) - Math.max(r.top, 0) > 40;
    }
    function setVisible(v) {
      visible = !!v;
      if (visible) {
        hydrateAround(cur > -1 ? cur : n);
        schedule();
      }
      else clearTimeout(tickTimer);
      syncNfcVideos();
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        setVisible(entries.some(function (en) { return en.isIntersecting; }));
      }, { threshold: [0, 0.01, 0.1, 0.25] }).observe(stage);
    }
    setVisible(stageInView());

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) clearTimeout(tickTimer);
      else schedule();
      syncNfcVideos();
    });

    if (box && typeof MutationObserver !== "undefined") {
      new MutationObserver(function () {
        if (boxOpen()) clearTimeout(tickTimer);
        else schedule();
        syncNfcVideos();
      }).observe(box, { attributes: true, attributeFilter: ["class"] });
    }

    syncPlay();
    update();
    requestAnimationFrame(function () {
      go(n, true);
      req();
      schedule();
    });
  });

  /* Insights clip: do not download or play until near the viewport. */
  function hydrateDeferredVideo(v) {
    if (!v || v.dataset.hydrated === "1") return;
    var poster = v.getAttribute("data-poster") || v.getAttribute("data-poster-jpg");
    if (poster && !v.getAttribute("poster")) v.setAttribute("poster", poster);
    var src = v.getAttribute("data-video-src");
    if (src && !v.querySelector("source")) {
      var s = document.createElement("source");
      s.src = src;
      s.type = "video/mp4";
      v.appendChild(s);
    }
    v.preload = "metadata";
    try { v.load(); } catch (err) {}
    v.dataset.hydrated = "1";
  }
  document.querySelectorAll("video[data-auto]").forEach(function (v) {
    v.muted = true;
    v.playsInline = true;
    function tryPlay() {
      hydrateDeferredVideo(v);
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    }
    if ("IntersectionObserver" in window) {
      var vo = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            tryPlay();
            vo.unobserve(v);
          }
        });
      }, { rootMargin: "300px 0px", threshold: 0.01 });
      vo.observe(v);
    }
  });

  /* Service worker: network/SWR for HTML so a new publish shows up without a manual refresh;
     cache-first for versioned CSS/JS/media so repeat visits are instant. Site stays usable if registration fails. */
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js?v=20261130t118", { scope: "./" }).catch(function () {});
    navigator.serviceWorker.addEventListener("message", function (ev) {
      if (ev.data && ev.data.type === "html-updated") {
        if (sessionStorage.getItem("aiot-sw-reloaded") === "1") return;
        sessionStorage.setItem("aiot-sw-reloaded", "1");
        location.reload();
      }
    });
    window.addEventListener("load", function () {
      setTimeout(function () { sessionStorage.removeItem("aiot-sw-reloaded"); }, 4000);
    });
  }
})();
