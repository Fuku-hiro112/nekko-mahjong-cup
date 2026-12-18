/**
 * ねっ子麻雀大会 / 文字ごとの飾り
 *
 * [data-split] の文字を1つずつ <span class="ch"> に分けて、順番 --i を持たせる。
 * スクリーンリーダーには元の文字列(.sr-only)を読ませ、分けた側は aria-hidden で隠す。
 * JS が動かなければ、そのまま普通の文字として出る。
 *
 * 使う HTML: [data-split](題字「麻雀大会」、各セクションの英字見出し)
 * 連動する CSS: .ch、.ch:nth-child(…)、.hero__main .ch、.sec-title__en .ch(--i で時間をずらす)
 */
(function () {
  'use strict';

  document.querySelectorAll('[data-split]').forEach(function (el) {
    var text = el.textContent.trim();
    var chars = el.ownerDocument.createElement('span');
    chars.setAttribute('aria-hidden', 'true');
    text.split('').forEach(function (c, i) {
      var s = el.ownerDocument.createElement('span');
      s.className = 'ch';
      s.style.setProperty('--i', i);
      s.textContent = c === ' ' ? ' ' : c;
      chars.appendChild(s);
    });
    var sr = el.ownerDocument.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;
    el.textContent = '';
    el.appendChild(sr);
    el.appendChild(chars);
  });
})();
