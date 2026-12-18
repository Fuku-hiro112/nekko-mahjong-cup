/**
 * ねっ子麻雀大会 / 応募ボタンを囲む点線の輪
 *
 * 角の丸みをボタンの高さの半分にしたいが、SVG の rect は割合で指定すると幅基準になって
 * 楕円になるので、実寸を測って入れる。ボタンの大きさが変わったら(画面幅など)測り直す。
 * 輪をどれだけ外側に描くか(--ring-pad)と線の太さ(--ring-stroke)は、CSS の .cta-ring に書いてあるものを読む。
 *
 * 使う HTML: .cta-ring > svg > rect
 * 連動する CSS: style.css「13. ENTRY」の .cta-ring、.cta-ring__line
 */
(function () {
  'use strict';

  var ring = document.querySelector('.cta-ring');
  if (!ring) return;

  var ringRect = ring.querySelector('rect');
  var sizeRing = function () {
    var style = getComputedStyle(ring);
    var PAD = parseFloat(style.getPropertyValue('--ring-pad')), STROKE = parseFloat(style.getPropertyValue('--ring-stroke'));
    if (isNaN(PAD) || isNaN(STROKE)) return;   // CSS が読めていない
    var w = ring.offsetWidth + PAD * 2 - STROKE, h = ring.offsetHeight + PAD * 2 - STROKE;
    ringRect.setAttribute('x', STROKE / 2);
    ringRect.setAttribute('y', STROKE / 2);
    ringRect.setAttribute('width', w);
    ringRect.setAttribute('height', h);
    ringRect.setAttribute('rx', h / 2);
  };
  sizeRing();
  if ('ResizeObserver' in window) new ResizeObserver(sizeRing).observe(ring);
})();
