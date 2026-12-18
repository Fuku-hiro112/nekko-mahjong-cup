/**
 * ねっ子麻雀大会 / MENU ボタンと全画面メニュー
 *
 * スクロールの位置を html のクラスで知らせ、MENU ボタン(.nav-toggle)で全画面メニュー(#site-nav)を開閉する。
 *   html.is-past-hero … ヒーロー(画面の高さの 7 割)を過ぎた。MENU ボタンはこれが付いてから出す
 *   html.menu-open    … メニューを開いている間。後ろのページをスクロールさせない
 * メニューは、中のリンクを押すか Esc で閉じる(Esc のときは MENU ボタンにフォーカスを戻す)。
 * JS が動かなければ、メニューはページ上部に普通の一覧として出る(CSS の html:not(.js))。
 *
 * 使う HTML: .nav-toggle[aria-expanded]、#site-nav
 * 連動する CSS: style.css「5. 浮遊ボタンとメニュー」
 */
(function () {
  'use strict';

  var root = document.documentElement;

  /* ---------- スクロールの位置 ---------- */
  var onScroll = function () {
    // MENU ボタンは、ヒーローを過ぎてから出す
    root.classList.toggle('is-past-hero', window.scrollY > window.innerHeight * 0.7);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- メニューの開閉 ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (!toggle || !nav) return;

  var setOpen = function (open) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    root.classList.toggle('menu-open', open);        // 全画面メニューの間は、後ろをスクロールさせない
  };

  toggle.addEventListener('click', function () {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  // メニュー内のリンクを押したら閉じる
  nav.addEventListener('click', function (event) {
    if (event.target.closest('a')) setOpen(false);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    if (toggle.getAttribute('aria-expanded') !== 'true') return;
    setOpen(false);
    toggle.focus();
  });
})();
