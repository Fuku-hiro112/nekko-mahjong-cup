/**
 * ねっ子麻雀大会 / スクロールで中身を順に出す(reveal)
 *
 * .reveal のセクションが画面に入ったら .is-visible を付ける(一度きり)。
 * セクション内の .rv には、上から順に現れるよう順番 --d(0〜8)を付ける。
 *
 * html の .anim は「このファイルが実際に動いた」印。CSS はこれが付いているときだけ .rv を隠す。
 * そのため、このファイルの読み込みに失敗しても、本文が隠れたままになることはない。
 * ほかの JS より先に読む(index.html の並び)。
 *
 * 連動する CSS: style.css「16. 動き(reveal)」の .anim .reveal 〜、.anim .reveal.is-visible 〜
 */
(function () {
  'use strict';

  // reveal で要素を隠すのは、このファイルが実際に動いたときだけにする
  document.documentElement.classList.add('anim');

  var revealTargets = document.querySelectorAll('.reveal');

  // 各セクションの .rv に順番(--d)を付けて、上から順に現れるようにする
  revealTargets.forEach(function (sec) {
    sec.querySelectorAll('.rv').forEach(function (el, i) { el.style.setProperty('--d', Math.min(i, 8)); });
  });

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target); // 一度きり
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });

    revealTargets.forEach(function (el) { observer.observe(el); });
  } else {
    // 非対応ブラウザでは最初から表示する
    revealTargets.forEach(function (el) { el.classList.add('is-visible'); });
  }
})();
