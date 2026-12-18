/**
 * ねっ子麻雀大会 / トーナメント表をスプレッドシートから作る
 *
 * 当日、主催者が動けなくても誰かが結果を入れられるようにするための仕組みです。
 * Googleスプレッドシートの「勝ち」欄に印を入れるだけで、この表が変わります。
 * GitHub も Python も要りません。
 *
 * シートはこの4列です（1行目は見出し）。
 *
 *     回戦 | 卓 | 参加者 | 勝ち
 *     1回戦 | 卓1 | ふろん | ○
 *
 * **2回戦以降はシートに書かなくて構いません。** 勝った人を集めて、
 * 自動的に組み直します(計算は bracket-core.js。このファイルは取り込みと描画だけ)。
 *
 * 取得に JSONP を使っているのは、Googleのスプレッドシートが
 * `Access-Control-Allow-Origin` を返さず、fetch では読めないためです
 * （実測して確認しました）。script タグでの読み込みなら制限を受けません。
 *
 * 使う HTML: [data-sheet](スプレッドシートID)、[data-sheet-name](シート名)。今は index.html で伏せてある
 * 先に読むもの: bracket-core.js(index.html でこのファイルより前に置く。無ければ何もしない)
 * 連動する CSS: style.css「12. TABLE」の .rounds 以下
 */
(function () {
  'use strict';

  var bracket = document.querySelector('[data-sheet]');

  if (bracket && bracket.dataset.sheet && window.bracketCore) {
    var core = window.bracketCore;            // 回戦・卓・勝ち上がりの計算(assets/js/bracket-core.js)
    var CB = 'nenekkoBracket';

    var esc = function (s) {
      return String(s).replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
      });
    };

    var render = function (rounds) {
      // **新しい回戦を上に出します**（決勝 → 2回戦 → 1回戦）。
      // 当日いちばん見たいのは最新の組み合わせなので、下までたどらせないため。
      // 勝ち上がりの計算は元の順序で済ませてあるので、ここで並べ替えても影響しません。
      var html = '<div class="rounds">';
      rounds.slice().reverse().forEach(function (rnd) {
        var isFinal = rnd.isFinal;
        html += '<div class="round' + (isFinal ? ' round--final' : '') + '">';
        html += '<h3 class="round__label">' + esc(rnd.label) + '</h3>';
        html += '<div class="round__tables">';
        rnd.tables.forEach(function (t) {
          html += '<div class="tablecard"><h4 class="tablecard__name">' + esc(t.vc) + '</h4>';
          html += '<ul class="tablecard__seats">';
          t.seats.forEach(function (s) {
            var cls = s.name === 'CPU' ? ' class="is-cpu"'
              : s.won ? (isFinal ? ' class="is-winner is-champion"' : ' class="is-winner"') : '';
            html += '<li' + cls + '>' + esc(s.name) + '</li>';
          });
          // 4人に満たない卓は、そのまま始めると空席にCPUが入る
          for (var k = t.seats.length; k < core.SEAT; k++) html += '<li class="is-cpu">CPU</li>';
          html += '</ul></div>';
        });
        html += '</div></div>';
      });
      bracket.innerHTML = html + '</div>';
    };

    window[CB] = function (res) {
      try {
        if (!res || !res.table || !res.table.rows) return;
        var rows = res.table.rows.map(function (row) {
          return (row.c || []).map(function (cell) { return cell && cell.v != null ? String(cell.v) : ''; });
        });
        var labels = (res.table.cols || []).map(function (c) { return (c && c.label) || ''; });
        var rounds = core.roundsFromSheet(rows, labels);
        if (rounds) render(rounds);
      } catch (e) {
        // 表が出ないだけで、ページの他は動き続けてほしいので握りつぶす
      }
    };

    var url = 'https://docs.google.com/spreadsheets/d/' + bracket.dataset.sheet +
      '/gviz/tq?tqx=responseHandler:' + CB +
      (bracket.dataset.sheetName ? '&sheet=' + encodeURIComponent(bracket.dataset.sheetName) : '') +
      '&headers=1&_=' + Date.now();                             // キャッシュ避け

    var tag = document.createElement('script');
    tag.src = url;
    tag.async = true;
    // 読めなかったときは、HTMLに書いてある「当日をお楽しみに」がそのまま残る
    document.head.appendChild(tag);
  }
})();
