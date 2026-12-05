/**
 * ねっ子麻雀大会 / script.js
 *
 * このファイルは「演出」と「ナビゲーション」だけを担当します。
 * 大会情報などの文言は index.html に直接書かれています（JSが動かなくても全文が読めます）。
 *
 *  1. 画像スロット   … assets/img/ の画像を、読み込めたものだけ表示
 *  2. カウントダウン … 開催日時までの残り。日時そのものはHTML側にも書いてあります
 *  0. 文字の分割     … [data-split] の文字を1つずつ飾れるようにする
 *  3. reveal        … スクロールでセクションの中身を順に表示
 *  4. スクロール状態 … ヒーローを過ぎたら MENU ボタンを出す
 *  5. メニュー開閉   … 全画面メニュー
 *  6. トーナメント表 … Googleスプレッドシートを読んで組み立て
 *  7. 参加のしかた   … 応募ボタンを囲む点線の大きさ合わせと、手牌のツモ・打牌
 *
 * 配牌の演出はCSSだけで完結させてあります。
 * このファイルの読み込みに失敗しても、本文が隠れたままになることはありません。
 */
(function () {
  'use strict';

  // reveal で要素を隠すのは、このファイルが実際に動いたときだけにする
  document.documentElement.classList.add('anim');

  /* ---------- 0. 文字ごとの飾り ----------
     [data-split] の文字を1つずつ <span class="ch"> に分けて、順番(--i)を持たせる。
     スクリーンリーダーには元の文字列を読ませ、分けた側は隠す。JS が動かなければ、そのまま普通の文字。 */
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

  /* ---------- 1. 画像スロット ----------
     ファイルが無いときに壊れた画像アイコンを出さないため、
     読み込めたことを確認してから hidden を外します。

       [data-img-slot]              … 画像1枚ぶんの枠
       [data-reveals="名前"]         … 読み込めたら、その名前のまとまりも一緒に出す
       [data-img-group="名前"]       … 見出しなど、まとまり側の要素

     ゲーム画面のスクショのように「1枚も置かれていないかもしれない」画像は、
     見出しごと消えるようにしておく。 */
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

  /* ---------- 2. カウントダウン ---------- */
  var countdown = document.querySelector('.countdown');
  if (countdown && countdown.dataset.deadline) {
    var target = new Date(countdown.dataset.deadline);

    if (!isNaN(target.getTime())) {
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
    }
  }

  /* ---------- 3. スクロール reveal ---------- */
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

  /* ---------- 4. スクロールでヘッダーを浮かせる ---------- */
  var root = document.documentElement;
  var onScroll = function () {
    root.classList.toggle('is-scrolled', window.scrollY > 40);
    // MENU ボタンは、ヒーローを過ぎてから出す
    root.classList.toggle('is-past-hero', window.scrollY > window.innerHeight * 0.7);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 5. モバイルナビ ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');

  if (toggle && nav) {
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
  }

  /* ---------- 6. トーナメント表をスプレッドシートから作る ----------
     当日、主催者が動けなくても誰かが結果を入れられるようにするための仕組みです。
     Googleスプレッドシートの「勝ち」欄に印を入れるだけで、この表が変わります。
     GitHub も Python も要りません。

     シートはこの4列です（1行目は見出し）。

         回戦 | 卓 | 参加者 | 勝ち
         1回戦 | 卓1 | ふろん | ○

     **2回戦以降はシートに書かなくて構いません。** 勝った人を集めて、
     ここで自動的に組み直します。

     取得に JSONP を使っているのは、Googleのスプレッドシートが
     `Access-Control-Allow-Origin` を返さず、fetch では読めないためです
     （実測して確認しました）。script タグでの読み込みなら制限を受けません。 */
  var bracket = document.querySelector('[data-sheet]');

  if (bracket && bracket.dataset.sheet) {
    var SEAT = 4;
    var CB = 'nenekkoBracket';

    var esc = function (s) {
      return String(s).replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
      });
    };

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

    var render = function (rounds) {
      // 「優勝」を出すのは決勝だけ。**卓が1つでも、見出しが決勝でなければ出さない**
      // （参加者が4人以下だと1回戦がそのまま1卓になり、優勝と誤表示していました）
      var last = rounds.length - 1;
      rounds.forEach(function (rnd, ri) {
        rnd.isFinal = ri === last && rnd.tables.length === 1 && rnd.label.indexOf('決勝') >= 0;
      });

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
          for (var k = t.seats.length; k < SEAT; k++) html += '<li class="is-cpu">CPU</li>';
          html += '</ul></div>';
        });
        html += '</div></div>';
      });
      bracket.innerHTML = html + '</div>';
    };

    // 見出しから列の位置を探す。メモ列を足したり並べ替えたりしても動くようにするため。
    // 見出しで見つからない列は、左から 回戦 / 卓 / 参加者 / 勝ち の順とみなします。
    var pickColumns = function (cols) {
      var idx = { round: 0, table: 1, name: 2, win: 3 };
      (cols || []).forEach(function (c, i) {
        var label = String((c && (c.label || '')) || '').trim();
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

    window[CB] = function (res) {
      try {
        if (!res || !res.table || !res.table.rows) return;
        var rows = res.table.rows.map(function (row) {
          return (row.c || []).map(function (cell) { return cell && cell.v != null ? String(cell.v) : ''; });
        });
        // URL に headers=1 を付けているので、見出し行は普通ここに入ってきません。
        // 入ってきたときのために落としますが、**1列目がちょうど「回戦」のときだけ**です。
        // 緩く判定すると「決勝」で始まる行まで見出しとみなして捨ててしまいます（実際に踏みました）。
        var idx = pickColumns(res.table.cols);
        if (rows.length && (rows[0][idx.round] || '').trim() === '回戦') rows.shift();
        var rounds = build(rows, idx);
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

  /* ---------- 7. 参加のしかた ---------- */

  // 応募ボタンを囲む点線。角の丸みをボタンの高さの半分にしたいが、SVG の rect は
  // 割合で指定すると幅基準になって楕円になるので、実寸を測って入れる。輪はボタンの 14px 外側(CSS の inset と同じ)
  var ring = document.querySelector('.cta-ring');
  if (ring) {
    var ringRect = ring.querySelector('rect');
    var PAD = 14, STROKE = 4;
    var sizeRing = function () {
      var w = ring.offsetWidth + PAD * 2 - STROKE, h = ring.offsetHeight + PAD * 2 - STROKE;
      ringRect.setAttribute('x', STROKE / 2);
      ringRect.setAttribute('y', STROKE / 2);
      ringRect.setAttribute('width', w);
      ringRect.setAttribute('height', h);
      ringRect.setAttribute('rx', h / 2);
    };
    sizeRing();
    if ('ResizeObserver' in window) new ResizeObserver(sizeRing).observe(ring);
  }

  // 手牌のツモ・打牌。約3秒ごとに右端へ1枚ツモり、少し間をおいてどれか1枚を捨てる(13枚に戻る)。
  // セクションが画面外のときとタブが裏のときは進めない。動きを減らす設定では並べたまま動かさない。
  var hand = document.querySelector('.tsumo');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (hand && !reduce) {
    var KINDS = [];
    ['m', 'p', 's'].forEach(function (s) { for (var n = 1; n <= 9; n++) KINDS.push(s + n); });
    for (var z = 1; z <= 7; z++) KINDS.push('z' + z);
    var SVG = 'http://www.w3.org/2000/svg';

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
      }, 800);
    }, 3000);
  }
})();
