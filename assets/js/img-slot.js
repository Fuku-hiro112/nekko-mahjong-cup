/**
 * ねっ子麻雀大会 / 画像スロット
 *
 * ファイルが無いときに壊れた画像アイコンを出さないため、
 * 読み込めたことを確認してから hidden を外します。
 *
 *   [data-img-slot]              … 画像1枚ぶんの枠(最初は hidden にしておく)
 *   [data-reveals="名前"]         … 読み込めたら、その名前のまとまりも一緒に出す
 *   [data-img-group="名前"]       … 見出しなど、まとまり側の要素
 *
 * ゲーム画面のスクショのように「1枚も置かれていないかもしれない」画像は、
 * 見出しごと消えるようにしておく。
 */
(function () {
  'use strict';

  document.querySelectorAll('[data-img-slot]').forEach(function (slot) {
    var img = slot.querySelector('img');
    if (!img) return;

    var reveal = function () {
      if (img.naturalWidth === 0) return;
      slot.hidden = false;

      var group = slot.dataset.reveals;
      if (!group) return;
      document.querySelectorAll('[data-img-group="' + group + '"]').forEach(function (owner) {
        owner.hidden = false;
      });
    };

    if (img.complete) reveal();
    else img.addEventListener('load', reveal);
  });
})();
