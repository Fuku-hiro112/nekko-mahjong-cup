/**
 * ねっ子麻雀大会 / 手牌のツモ・打牌(飾り)
 *
 * 約3秒(DRAW_EVERY)ごとに右端へ1枚ツモり(.is-drawn)、0.8秒(DISCARD_AFTER)おいてどれか1枚を捨てる(.is-discarded)。
 * 捨てた牌は動きが終わったら取り除くので、13枚に戻る。
 * セクションが画面外のときとタブが裏のときは進めない。動きを減らす設定では並べたまま動かさない。
 *
 * 使う HTML: .tsumo(13枚の <svg class="pai">)、index.html の牌の定義 #t-m1 〜 #t-z7
 * 連動する CSS: style.css「13. ENTRY」の .tsumo .is-drawn(tsumo-in)、.tsumo .is-discarded(tsumo-out)。
 *   動きの長さは、tsumo-in < DISCARD_AFTER、tsumo-out < DRAW_EVERY − DISCARD_AFTER に収めておく
 *   (変えるときは両方を見る。tests/e2e/behavior.spec.js の手牌のテストが確かめている)
 */
(function () {
  'use strict';

  var hand = document.querySelector('.tsumo');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!hand || reduce) return;

  var KINDS = [];
  ['m', 'p', 's'].forEach(function (s) { for (var n = 1; n <= 9; n++) KINDS.push(s + n); });
  for (var z = 1; z <= 7; z++) KINDS.push('z' + z);
  var SVG = 'http://www.w3.org/2000/svg';
  var DRAW_EVERY = 3000, DISCARD_AFTER = 800;   // ミリ秒

  var handVisible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      handVisible = entries[0].isIntersecting;
    }).observe(hand);
  }

  setInterval(function () {
    if (!handVisible || document.hidden) return;
    // ツモ
    var tile = document.createElementNS(SVG, 'svg');
    tile.setAttribute('class', 'pai is-drawn');
    var use = document.createElementNS(SVG, 'use');
    use.setAttribute('href', '#t-' + KINDS[Math.floor(Math.random() * KINDS.length)]);
    tile.appendChild(use);
    hand.appendChild(tile);
    // 打牌(ツモった牌も含めた14枚から1枚)
    setTimeout(function () {
      var tiles = hand.querySelectorAll('.pai:not(.is-discarded)');
      var out = tiles[Math.floor(Math.random() * tiles.length)];
      out.classList.add('is-discarded');
      out.addEventListener('animationend', function () { out.remove(); }, { once: true });
    }, DISCARD_AFTER);
  }, DRAW_EVERY);
})();
