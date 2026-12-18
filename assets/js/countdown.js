/**
 * ねっ子麻雀大会 / 開催までのカウントダウン
 *
 * .countdown の data-deadline(開催日時)までの残りを「日・時間・分」で出し、30秒ごとに更新する。
 * 値が変わった欄だけ小さく跳ねさせる(.is-bumped)。開催日時を過ぎたら黙って消す。
 * 日時そのものは HTML 側にも書いてあり、JS が動かなければカウントダウンは hidden のまま。
 *
 * 使う HTML: .countdown[data-deadline]、[data-unit="days" | "hours" | "minutes"]
 * 連動する CSS: .countdown[hidden]、.countdown__cell b.is-bumped
 */
(function () {
  'use strict';

  var countdown = document.querySelector('.countdown');
  if (!countdown || !countdown.dataset.deadline) return;

  var target = new Date(countdown.dataset.deadline);
  if (isNaN(target.getTime())) return;

  var cells = {};
  countdown.querySelectorAll('[data-unit]').forEach(function (el) {
    cells[el.dataset.unit] = el;
  });

  // 値が変わったセルだけ小さく跳ねさせる
  var put = function (el, value) {
    var next = String(value);
    if (el.textContent === next) return;
    el.textContent = next;
    el.classList.remove('is-bumped');
    void el.offsetWidth;         // アニメーションを再生し直すための強制リフロー
    el.classList.add('is-bumped');
  };

  var first = true;
  var tick = function () {
    var minutes = Math.floor((target - new Date()) / 60000);
    if (minutes < 0) {          // 開催日を過ぎたら黙って消す
      countdown.hidden = true;
      return false;
    }
    if (first) {                // 初回は跳ねさせない（入場アニメと重なるため）
      cells.days.textContent = Math.floor(minutes / 1440);
      cells.hours.textContent = Math.floor((minutes % 1440) / 60);
      cells.minutes.textContent = minutes % 60;
      first = false;
    } else {
      put(cells.days, Math.floor(minutes / 1440));
      put(cells.hours, Math.floor((minutes % 1440) / 60));
      put(cells.minutes, minutes % 60);
    }
    countdown.hidden = false;
    return true;
  };

  if (tick()) setInterval(tick, 30000);
})();
