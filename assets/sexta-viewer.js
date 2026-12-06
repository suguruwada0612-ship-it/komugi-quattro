/* SEXTA 公開技術資料 スライドビューア（依存ライブラリなし） */
(function () {
  "use strict";
  var deck = document.querySelector("[data-deck]");
  if (!deck) return;

  var stage = deck.querySelector(".deck-stage");
  var image = deck.querySelector("[data-deck-image]");
  var count = deck.querySelector("[data-deck-count]");
  var title = deck.querySelector("[data-deck-title]");
  var prevButtons = deck.querySelectorAll("[data-deck-prev]");
  var nextButtons = deck.querySelectorAll("[data-deck-next]");
  var fullButton = deck.querySelector("[data-deck-fullscreen]");
  var thumbs = Array.prototype.slice.call(deck.querySelectorAll("[data-deck-thumb]"));
  var total = thumbs.length;
  var current = 1;

  function slideOf(thumb) {
    return {
      src: thumb.getAttribute("data-src"),
      label: thumb.getAttribute("data-title"),
      alt: thumb.getAttribute("data-alt")
    };
  }

  function show(n, options) {
    options = options || {};
    n = Math.max(1, Math.min(total, n));
    current = n;
    var slide = slideOf(thumbs[n - 1]);
    image.src = slide.src;
    image.alt = slide.alt;
    count.textContent = n + " / " + total;
    title.textContent = n + "．" + slide.label;
    thumbs.forEach(function (thumb, i) {
      if (i === n - 1) thumb.setAttribute("aria-current", "true");
      else thumb.removeAttribute("aria-current");
    });
    Array.prototype.forEach.call(prevButtons, function (b) { b.disabled = n === 1; });
    Array.prototype.forEach.call(nextButtons, function (b) { b.disabled = n === total; });
    if (!options.skipScroll && !isFullscreen()) {
      var strip = thumbs[n - 1].closest(".deck-thumbs");
      var item = thumbs[n - 1].parentNode;
      if (strip && item) {
        strip.scrollLeft = item.offsetLeft - strip.offsetLeft - (strip.clientWidth - item.clientWidth) / 2;
      }
    }
    if (!options.skipHash && window.history && history.replaceState) {
      history.replaceState(null, "", "#slide-" + n);
    }
    if (n < total) { new Image().src = slideOf(thumbs[n]).src; }
  }

  function fromHash() {
    var match = /^#slide-(\d+)$/.exec(window.location.hash);
    return match ? parseInt(match[1], 10) : null;
  }

  // 全画面：Fullscreen API が使えない環境（iPhone の Safari など）では画面内の擬似全画面に切り替える
  var nativeRequest = deck.requestFullscreen || deck.webkitRequestFullscreen;
  var nativeExit = document.exitFullscreen || document.webkitExitFullscreen;
  function nativeElement() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function isFullscreen() { return deck.classList.contains("is-fullscreen"); }
  function applyFullscreen(on) {
    deck.classList.toggle("is-fullscreen", on);
    document.body.classList.toggle("deck-locked", on);
    fullButton.textContent = on ? "全画面を終了" : "全画面表示";
    fullButton.setAttribute("aria-pressed", on ? "true" : "false");
  }
  function toggleFullscreen() {
    if (isFullscreen()) {
      if (nativeElement() && nativeExit) nativeExit.call(document);
      applyFullscreen(false);
      return;
    }
    if (nativeRequest) {
      try {
        var result = nativeRequest.call(deck);
        if (result && result.catch) result.catch(function () { applyFullscreen(true); });
      } catch (e) { /* 擬似全画面で継続 */ }
    }
    applyFullscreen(true);
  }
  function onNativeChange() { if (!nativeElement() && isFullscreen()) applyFullscreen(false); }
  document.addEventListener("fullscreenchange", onNativeChange);
  document.addEventListener("webkitfullscreenchange", onNativeChange);

  Array.prototype.forEach.call(prevButtons, function (b) { b.addEventListener("click", function () { show(current - 1); }); });
  Array.prototype.forEach.call(nextButtons, function (b) { b.addEventListener("click", function () { show(current + 1); }); });
  fullButton.addEventListener("click", toggleFullscreen);
  thumbs.forEach(function (thumb, i) {
    thumb.addEventListener("click", function () { show(i + 1); });
  });

  // 本文中の「#slide-N」リンク（スライド一覧）からの移動
  document.addEventListener("click", function (event) {
    var link = event.target.closest ? event.target.closest('a[href^="#slide-"]') : null;
    if (!link) return;
    var n = parseInt(link.getAttribute("href").replace("#slide-", ""), 10);
    if (!n) return;
    event.preventDefault();
    show(n);
    deck.scrollIntoView({ block: "start" });
  });
  window.addEventListener("hashchange", function () {
    var n = fromHash();
    if (n && n !== current) show(n, { skipHash: true });
  });

  // キーボード操作
  document.addEventListener("keydown", function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    var tag = event.target && event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    var key = event.key;
    if (key === "ArrowRight" || key === "PageDown") { show(current + 1); event.preventDefault(); }
    else if (key === "ArrowLeft" || key === "PageUp") { show(current - 1); event.preventDefault(); }
    else if (key === "Home") { show(1); event.preventDefault(); }
    else if (key === "End") { show(total); event.preventDefault(); }
    else if (key === "f" || key === "F") { toggleFullscreen(); event.preventDefault(); }
    else if (key === "Escape" && isFullscreen() && !nativeElement()) { applyFullscreen(false); }
  });

  // スワイプ操作（スマートフォン）
  var startX = null, startY = null;
  stage.addEventListener("touchstart", function (event) {
    if (event.touches.length !== 1) { startX = null; return; }
    startX = event.touches[0].clientX; startY = event.touches[0].clientY;
  }, { passive: true });
  stage.addEventListener("touchend", function (event) {
    if (startX === null) return;
    var dx = event.changedTouches[0].clientX - startX;
    var dy = event.changedTouches[0].clientY - startY;
    startX = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
  }, { passive: true });

  deck.classList.add("is-ready");
  show(fromHash() || 1, { skipHash: !fromHash(), skipScroll: true });
})();
