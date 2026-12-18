/**
 * ねっ子麻雀大会 / トーナメント表の計算
 *
 * スプレッドシートの行から「回戦 → 卓 → 席」を組み立て、シートに無い先の回戦を勝った人から組む。
 * 画面には触らない(取り込みと描画は bracket.js)。node --test でも読めるようにしてある。
 *
 * 公開するもの(ブラウザでは window.bracketCore):
 *   SEAT                         … 1卓の席の数
 *   roundsFromSheet(rows, labels) … 回戦の配列。使える行が無ければ null
 *       rows   … シートの行。各行は文字列の配列(見出し行が混ざっていてもよい)
 *       labels … 列の見出し。見つからない列は左から 回戦 / 卓 / 参加者 / 勝ち の順とみなす
 *       戻り値 … [{ label, isFinal, tables: [{ vc, seats: [{ name, won }] }] }]
 *                 回戦はシートに出てきた順(古い順)。卓は番号順。
 *
 * 守っている決まり:
 *   - CPU は勝ち上がらない(上位に入ったら、その下の人が繰り上がる決まり)
 *   - 「決勝」は、最後の回戦で、卓が1つで、見出しに「決勝」を含むときだけ
 *   - 渡された rows は書き換えない
 */
(function (root) {
  'use strict';

  var SEAT = 4;

  // 「勝ち」の欄がこれらのときは、勝ちにしません。
  // **チェックボックスは、外していても false という値が入ります。**
  // 「何か入っていれば勝ち」にすると、外したチェックや「×」まで勝ちになります
  // （実際にそうなっていました）。負けを表す書きかたはここに足してください。
  var NOT_WON = ['', 'false', '0', '×', 'ｘ', 'x', '✕', '✗', '-', '－', 'ー',
                 'なし', '負け', 'まけ', 'no', 'n'];

  var isWon = function (v) {
    return NOT_WON.indexOf(String(v == null ? '' : v).trim().toLowerCase()) < 0;
  };

  // **CPUは勝ち上がりません。**（上位に入ったら、その下の人が繰り上がる決まり）
  // 間違って印を付けても次の回戦に出てこないよう、ここで弾いています。
  var isCpu = function (name) {
    return /^cpu$/i.test(String(name).trim());
  };

  // 卓を番号順に並べる。**シートに書いた順のままだと「卓2, 卓1, 卓3」のように出ます。**
  // 表示だけでなく、次の回戦へ配る順番もこれで決まるので、ここでそろえておきます。
  var byNumber = function (a, b) {
    var na = parseInt(String(a).replace(/[^0-9]/g, ''), 10);
    var nb = parseInt(String(b).replace(/[^0-9]/g, ''), 10);
    if (!isNaN(na) && !isNaN(nb) && na !== nb) return na - nb;
    return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
  };

  // 勝った人を集めて次の回戦を組む（update_bracket.py と同じ配りかた）
  var nextRound = function (winners) {
    var n = Math.max(1, Math.ceil(winners.length / SEAT));
    var tables = [];
    for (var i = 0; i < n; i++) tables.push({ vc: '卓' + (i + 1), seats: [] });
    winners.forEach(function (name, i) {
      tables[i % n].seats.push({ name: name, won: false });
    });
    return tables;
  };

  // 見出しから列の位置を探す。メモ列を足したり並べ替えたりしても動くようにするため。
  // 見出しで見つからない列は、左から 回戦 / 卓 / 参加者 / 勝ち の順とみなします。
  var pickColumns = function (labels) {
    var idx = { round: 0, table: 1, name: 2, win: 3 };
    (labels || []).forEach(function (l, i) {
      var label = String(l || '').trim();
      if (!label) return;
      if (/回戦|ラウンド/.test(label)) idx.round = i;
      else if (/卓|テーブル|部屋/.test(label)) idx.table = i;
      else if (/参加者|名前|プレイヤー|ユーザー/.test(label)) idx.name = i;
      else if (/勝/.test(label)) idx.win = i;
    });
    return idx;
  };

  var build = function (rows, idx) {
    // 「回戦 → 卓 → 参加者」の順にまとめる。シートの並び順をそのまま活かす
    var order = [], byRound = {};
    rows.forEach(function (r) {
      var round = (r[idx.round] || '').trim(),
          vc = (r[idx.table] || '').trim(),
          name = (r[idx.name] || '').trim();
      if (!round || !vc || !name) return;
      if (!byRound[round]) { byRound[round] = { label: round, order: [], tables: {} }; order.push(round); }
      var R = byRound[round];
      if (!R.tables[vc]) { R.tables[vc] = { vc: vc, seats: [] }; R.order.push(vc); }
      R.tables[vc].seats.push({ name: name, won: !isCpu(name) && isWon(r[idx.win]) });
    });
    if (!order.length) return null;

    var rounds = order.map(function (k) {
      var R = byRound[k];
      return { label: R.label, tables: R.order.slice().sort(byNumber).map(function (v) { return R.tables[v]; }) };
    });

    // シートに無い先の回戦は、勝った人から組み立てる
    var guard = 0;
    while (guard++ < 10) {
      var last = rounds[rounds.length - 1];
      if (last.tables.length === 1) break;                    // 決勝まで来た
      var perTable = [];
      var done = last.tables.every(function (t) {
        var w = t.seats.filter(function (s) { return s.won; });
        if (!w.length) return false;                          // まだ手が付いていない卓がある
        perTable.push(w);
        return true;
      });
      if (!done) break;

      // **勝ち上がる人数は卓によって違ってかまいません。**（参加人数で変わるため）
      // 各卓に1人でも印があれば次の回戦を組みます。
      var winners = [];
      perTable.forEach(function (w) {
        w.forEach(function (s) { winners.push(s.name); });
      });
      if (!winners.length) break;
      var tables = nextRound(winners);
      rounds.push({ label: tables.length === 1 ? '決勝' : (rounds.length + 1) + '回戦', tables: tables });
    }
    return rounds;
  };

  // 「優勝」を出すのは決勝だけ。**卓が1つでも、見出しが決勝でなければ出さない**
  // （参加者が4人以下だと1回戦がそのまま1卓になり、優勝と誤表示していました）
  var markFinal = function (rounds) {
    var last = rounds.length - 1;
    rounds.forEach(function (rnd, ri) {
      rnd.isFinal = ri === last && rnd.tables.length === 1 && rnd.label.indexOf('決勝') >= 0;
    });
    return rounds;
  };

  var roundsFromSheet = function (rows, labels) {
    var idx = pickColumns(labels);
    // URL に headers=1 を付けているので、見出し行は普通ここに入ってきません。
    // 入ってきたときのために落としますが、**1列目がちょうど「回戦」のときだけ**です。
    // 緩く判定すると「決勝」で始まる行まで見出しとみなして捨ててしまいます（実際に踏みました）。
    var body = rows.length && (rows[0][idx.round] || '').trim() === '回戦' ? rows.slice(1) : rows;
    var rounds = build(body, idx);
    return rounds ? markFinal(rounds) : null;
  };

  var api = { SEAT: SEAT, roundsFromSheet: roundsFromSheet };
  if (typeof module === 'object' && module.exports) module.exports = api;   // node --test から読むとき
  else root.bracketCore = api;
})(this);
