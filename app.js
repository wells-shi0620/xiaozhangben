(function () {
  'use strict';

  /* ================= 数据 ================= */
  var KEY = 'xzb.records.v1';

  var CATS = {
    expense: [
      { id: 'food',    n: '餐饮', e: '🍚', c: '#FF8A5B' },
      { id: 'traffic', n: '交通', e: '🚌', c: '#4EA8DE' },
      { id: 'shop',    n: '购物', e: '🛍️', c: '#C77DFF' },
      { id: 'daily',   n: '日用', e: '🧴', c: '#52B788' },
      { id: 'fun',     n: '娱乐', e: '🎮', c: '#FFB703' },
      { id: 'med',     n: '医疗', e: '💊', c: '#EF476F' },
      { id: 'study',   n: '学习', e: '📚', c: '#457B9D' },
      { id: 'house',   n: '住房', e: '🏠', c: '#8D99AE' },
      { id: 'gift',    n: '人情', e: '🎁', c: '#F28482' },
      { id: 'other',   n: '其他', e: '📦', c: '#9AA0A6' }
    ],
    income: [
      { id: 'salary', n: '工资', e: '💰', c: '#2A9D8F' },
      { id: 'bonus',  n: '奖金', e: '🎉', c: '#E9C46A' },
      { id: 'part',   n: '兼职', e: '💼', c: '#457B9D' },
      { id: 'invest', n: '理财', e: '📈', c: '#52B788' },
      { id: 'red',    n: '红包', e: '🧧', c: '#EF476F' },
      { id: 'iother', n: '其他', e: '📦', c: '#9AA0A6' }
    ]
  };

  var records = [];
  var state = { tab: 'home', month: curMonth(), statsType: 'expense', sheet: null };

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function curMonth() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function todayStr() { return curMonth() + '-' + pad(new Date().getDate()); }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var p = JSON.parse(raw);
      if (p && Array.isArray(p.records)) records = p.records;
    } catch (e) { records = []; }
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify({ version: 1, records: records })); }
    catch (e) { toast('保存失败：存储空间不足'); }
  }

  /* ================= 工具 ================= */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(cents) {
    return (cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtInt(cents) {
    return Math.round(cents / 100).toLocaleString('en-US');
  }
  function catOf(r) {
    var arr = CATS[r.type] || CATS.expense;
    for (var i = 0; i < arr.length; i++) if (arr[i].id === r.cat) return arr[i];
    return { id: 'other', n: '其他', e: '📦', c: '#9AA0A6' };
  }
  function recordsOfMonth(m) {
    return records.filter(function (r) { return r.date && r.date.slice(0, 7) === m; })
      .sort(function (a, b) {
        if (a.date !== b.date) return a.date < b.date ? 1 : -1;
        return (b.ts || 0) - (a.ts || 0);
      });
  }
  function total(list, type) {
    return list.reduce(function (s, r) { return r.type === type ? s + r.amount : s; }, 0);
  }
  function shiftMonth(m, d) {
    var p = m.split('-'), y = +p[0], mm = +p[1];
    var dt = new Date(y, mm - 1 + d, 1);
    return dt.getFullYear() + '-' + pad(dt.getMonth() + 1);
  }
  function monthText(m) { var p = m.split('-'); return p[0] + '年' + (+p[1]) + '月'; }
  function monthShort(m) { var p = m.split('-'); return (+p[1]) + '月'; }
  function elapsedDays(m) {
    var cm = curMonth();
    if (m === cm) return new Date().getDate();
    if (m > cm) return 1;
    var p = m.split('-');
    return new Date(+p[0], +p[1], 0).getDate();
  }
  function dateLabel(d) {
    if (d === todayStr()) return '今天';
    var y = new Date(); y.setDate(y.getDate() - 1);
    var yst = y.getFullYear() + '-' + pad(y.getMonth() + 1) + '-' + pad(y.getDate());
    if (d === yst) return '昨天';
    var p = d.split('-');
    var w = ['日', '一', '二', '三', '四', '五', '六'][new Date(+p[0], +p[1] - 1, +p[2]).getDay()];
    return (+p[1]) + '月' + (+p[2]) + '日 周' + w;
  }
  function groupByCat(list, type) {
    var map = {}, out = [];
    list.forEach(function (r) {
      if (r.type !== type) return;
      var c = catOf(r);
      if (!map[c.id]) { map[c.id] = { cat: c, amount: 0, count: 0 }; out.push(map[c.id]); }
      map[c.id].amount += r.amount; map[c.id].count++;
    });
    return out.sort(function (a, b) { return b.amount - a.amount; });
  }
  function isStandalone() {
    return window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  }

  /* ================= 视图 ================= */
  function monthPill() {
    return '<div class="month">' +
      '<button data-act="month" data-d="-1" aria-label="上个月">‹</button>' +
      '<span class="m-label">' + monthText(state.month) + '</span>' +
      '<button data-act="month" data-d="1" aria-label="下个月">›</button>' +
      '</div>';
  }

  function recRow(r) {
    var c = catOf(r);
    return '<div class="rec" data-act="edit" data-id="' + r.id + '">' +
      '<span class="chip" style="background:' + c.c + '22">' + c.e + '</span>' +
      '<div class="rec-main"><div class="rec-t">' + c.n + '</div>' +
      (r.note ? '<div class="rec-n">' + esc(r.note) + '</div>' : '') +
      '</div>' +
      '<div class="rec-a ' + r.type + '">' + (r.type === 'income' ? '+' : '-') + '¥' + fmt(r.amount) + '</div>' +
      '</div>';
  }

  function catRow(g, sum) {
    var pct = sum ? Math.round(g.amount / sum * 100) : 0;
    return '<div class="cat-row">' +
      '<span class="cat-emoji" style="background:' + g.cat.c + '22">' + g.cat.e + '</span>' +
      '<span class="cat-name">' + g.cat.n + '</span>' +
      '<span class="cat-bar"><i style="width:' + Math.max(pct, 4) + '%;background:' + g.cat.c + '"></i></span>' +
      '<span class="cat-amt">' + fmt(g.amount) + '</span>' +
      '</div>';
  }

  function renderHome() {
    var list = recordsOfMonth(state.month);
    var exp = total(list, 'expense'), inc = total(list, 'income');
    var perDay = Math.round(exp / elapsedDays(state.month));
    var byCat = groupByCat(list, 'expense');
    var recent = list.slice(0, 6);

    var html = '<div class="topbar"><h1 class="title">概览</h1>' + monthPill() + '</div>' +
      '<div class="hero">' +
        '<div class="hero-k">本月支出</div>' +
        '<div class="hero-v"><i>¥</i>' + fmt(exp) + '</div>' +
        '<div class="hero-row"><span>收入 ¥' + fmt(inc) + '</span><span>结余 ¥' + fmt(inc - exp) + '</span></div>' +
      '</div>' +
      '<div class="mini">' +
        '<div class="card"><b>¥' + fmt(perDay) + '</b><span>日均支出</span></div>' +
        '<div class="card"><b>' + list.length + '</b><span>本月笔数</span></div>' +
      '</div>';

    if (byCat.length) {
      html += '<div class="card"><div class="card-h"><span>支出构成</span><span>' + byCat.length + ' 个分类</span></div>' +
        byCat.slice(0, 4).map(function (g) { return catRow(g, exp); }).join('') + '</div>';
    }

    if (recent.length) {
      html += '<div class="card"><div class="card-h"><span>最近记录</span>' +
        '<span data-act="tab" data-tab="list">全部 ›</span></div>' +
        recent.map(recRow).join('') + '</div>';
    } else {
      html += '<div class="empty">这个月还没有记录<br>点下面的 ＋ 记第一笔</div>';
    }
    return html;
  }

  function renderList() {
    var list = recordsOfMonth(state.month);
    var exp = total(list, 'expense'), inc = total(list, 'income');

    var dates = [];
    list.forEach(function (r) { if (dates.indexOf(r.date) < 0) dates.push(r.date); });
    dates.sort().reverse();

    var body = dates.length ? dates.map(function (d) {
      var items = list.filter(function (r) { return r.date === d; });
      var de = total(items, 'expense'), di = total(items, 'income');
      var sm = [];
      if (de) sm.push('支出 ¥' + fmt(de));
      if (di) sm.push('收入 ¥' + fmt(di));
      return '<div class="day"><div class="day-h"><span>' + dateLabel(d) + '</span><span>' + sm.join(' · ') + '</span></div>' +
        '<div class="card plain">' + items.map(recRow).join('') + '</div></div>';
    }).join('') : '<div class="empty">这个月还没有记录</div>';

    return '<div class="topbar"><h1 class="title">明细</h1>' + monthPill() + '</div>' +
      '<div class="sumline"><span>支出 <b>¥' + fmt(exp) + '</b></span><span>收入 <b class="g">¥' + fmt(inc) + '</b></span></div>' +
      body;
  }

  function renderStats() {
    var t = state.statsType;
    var list = recordsOfMonth(state.month);
    var sum = total(list, t);
    var byCat = groupByCat(list, t);

    var months = [];
    for (var i = 5; i >= 0; i--) months.push(shiftMonth(state.month, -i));
    var vals = months.map(function (m) { return total(recordsOfMonth(m), t); });
    var max = Math.max.apply(null, vals.concat([1]));

    var chart = '<div class="chart">' + months.map(function (m, idx) {
      var h = Math.round(vals[idx] / max * 112);
      return '<div class="col' + (m === state.month ? ' cur' : '') + '">' +
        '<div class="col-track"><div class="bar' + (vals[idx] ? '' : ' zero') + '" style="height:' + Math.max(h, 3) + 'px"></div></div>' +
        '<div class="bar-l">' + monthShort(m) + '</div></div>';
    }).join('') + '</div>';

    var rank = byCat.length ? byCat.map(function (g, idx) {
      var pct = sum ? (g.amount / sum * 100) : 0;
      return '<div class="rank">' +
        '<span class="rank-idx">' + (idx + 1) + '</span>' +
        '<span class="rank-emoji" style="background:' + g.cat.c + '22">' + g.cat.e + '</span>' +
        '<div class="rank-mid">' +
          '<div class="rank-top"><span>' + g.cat.n + ' · ' + g.count + ' 笔</span><span class="rank-amt">¥' + fmt(g.amount) + '</span></div>' +
          '<div class="rank-pct">' + pct.toFixed(1) + '%</div>' +
          '<div class="rank-bar"><i style="width:' + Math.max(pct, 2) + '%;background:' + g.cat.c + '"></i></div>' +
        '</div></div>';
    }).join('') : '<div class="empty">本月还没有' + (t === 'expense' ? '支出' : '收入') + '记录</div>';

    return '<div class="topbar"><h1 class="title">统计</h1>' + monthPill() + '</div>' +
      '<div class="seg" style="margin-bottom:2px">' +
        '<button data-act="spseg" data-type="expense" class="' + (t === 'expense' ? 'on' : '') + '">支出</button>' +
        '<button data-act="spseg" data-type="income" class="' + (t === 'income' ? 'on' : '') + '">收入</button>' +
      '</div>' +
      '<div class="hero" style="margin-top:13px">' +
        '<div class="hero-k">' + monthText(state.month) + (t === 'expense' ? ' 支出' : ' 收入') + '</div>' +
        '<div class="hero-v"><i>¥</i>' + fmt(sum) + '</div>' +
        '<div class="hero-row"><span>共 ' + list.filter(function (r) { return r.type === t; }).length + ' 笔</span>' +
        '<span>' + (byCat.length ? '最大一项 ¥' + fmt(byCat[0].amount) : '暂无数据') + '</span></div>' +
      '</div>' +
      '<div class="card"><div class="card-h"><span>近 6 个月趋势</span><span>单位：元</span></div>' + chart + '</div>' +
      '<div class="card"><div class="card-h"><span>分类排行</span><span>' + byCat.length + ' 类</span></div>' + rank + '</div>';
  }

  function renderMe() {
    var n = records.length;
    var ms = {};
    records.forEach(function (r) { if (r.date) ms[r.date.slice(0, 7)] = 1; });
    var monthCount = Object.keys(ms).length;
    var allExp = total(records, 'expense');

    var install = isStandalone() ? '' :
      '<div class="card"><div class="card-h"><span>装到 iPhone 主屏幕</span><span>一次就好</span></div>' +
      '<ol class="steps">' +
      '<li>用 Safari 打开这个页面</li>' +
      '<li>点底部中间的「分享」按钮</li>' +
      '<li>在列表里选「添加到主屏幕」</li>' +
      '<li>右上角点「添加」即可</li>' +
      '</ol></div>';

    return '<div class="topbar"><h1 class="title">我的</h1></div>' +
      '<div class="mini" style="grid-template-columns:1fr 1fr 1fr;margin-top:0">' +
        '<div class="card"><b>' + n + '</b><span>累计笔数</span></div>' +
        '<div class="card"><b>' + monthCount + '</b><span>记账月份</span></div>' +
        '<div class="card"><b>' + fmtInt(allExp) + '</b><span>累计支出</span></div>' +
      '</div>' +
      install +
      '<div class="rows">' +
        '<button class="row" data-act="export"><span>导出备份</span><span class="r2">JSON ›</span></button>' +
        '<button class="row" data-act="import"><span>导入备份</span><span class="r2">合并 ›</span></button>' +
        '<button class="row danger" data-act="clear"><span>清空所有记录</span><span class="r2">›</span></button>' +
      '</div>' +
      '<p class="foot">小账本 v1.0<br>数据只保存在这台手机的本地存储里，不上传任何服务器<br>换机前请先导出备份</p>' +
      '<input type="file" id="fileInput" accept=".json,application/json" hidden>';
  }

  var RENDERERS = { home: renderHome, list: renderList, stats: renderStats, me: renderMe };

  function render() {
    ['home', 'list', 'stats', 'me'].forEach(function (k) {
      var el = document.getElementById('view-' + k);
      el.hidden = state.tab !== k;
      if (state.tab === k) el.innerHTML = RENDERERS[k]();
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
      b.classList.toggle('on', b.dataset.tab === state.tab);
    });
    window.scrollTo(0, 0);
  }

  /* ================= 记账面板 ================= */
  function openSheet(rec) {
    if (rec) {
      state.sheet = { id: rec.id, type: rec.type, cat: rec.cat, amount: String(rec.amount / 100), date: rec.date, note: rec.note || '' };
    } else {
      var d = state.month === curMonth() ? todayStr() : state.month + '-01';
      state.sheet = { id: null, type: 'expense', cat: 'food', amount: '0', date: d, note: '' };
    }
    paintSheet();
    document.getElementById('mask').classList.add('on');
    document.getElementById('sheet').classList.add('on');
    document.body.style.overflow = 'hidden';
  }

  function closeSheet() {
    document.getElementById('mask').classList.remove('on');
    document.getElementById('sheet').classList.remove('on');
    document.body.style.overflow = '';
  }

  function paintSheet() {
    var s = state.sheet;
    if (!s) return;
    Array.prototype.forEach.call(document.querySelectorAll('#seg button'), function (b) {
      b.classList.toggle('on', b.dataset.type === s.type);
    });
    document.getElementById('catGrid').innerHTML = CATS[s.type].map(function (c) {
      return '<button class="cat' + (c.id === s.cat ? ' on' : '') + '" data-act="cat" data-cat="' + c.id + '">' +
        '<span class="e" style="background:' + c.c + '22">' + c.e + '</span>' +
        '<span class="n">' + c.n + '</span></button>';
    }).join('');
    var amt = document.getElementById('amtText');
    amt.textContent = s.amount;
    amt.style.fontSize = s.amount.length > 9 ? '26px' : s.amount.length > 7 ? '32px' : '38px';
    document.getElementById('dateInput').value = s.date;
    document.getElementById('noteInput').value = s.note;
    document.getElementById('delBtn').hidden = !s.id;
  }

  function press(k) {
    var s = state.sheet;
    if (!s) return;
    var a = s.amount;
    if (k === 'del') {
      a = a.length > 1 ? a.slice(0, -1) : '0';
    } else if (k === '.') {
      if (a.indexOf('.') < 0) a = a + '.';
    } else {
      if (a === '0') {
        a = k;
      } else {
        var parts = a.split('.');
        if (parts[1] !== undefined && parts[1].length >= 2) { s.amount = a; paintSheet(); return; }
        if (parts[1] === undefined && parts[0].length >= 8) { s.amount = a; paintSheet(); return; }
        a = a + k;
      }
    }
    s.amount = a;
    paintSheet();
  }

  function saveRecord() {
    var s = state.sheet;
    var cents = Math.round(parseFloat(s.amount || '0') * 100);
    if (!cents || cents <= 0 || isNaN(cents)) { toast('请先输入金额'); return; }
    var isEdit = !!s.id;
    if (isEdit) {
      for (var i = 0; i < records.length; i++) {
        if (records[i].id === s.id) {
          records[i].type = s.type; records[i].amount = cents; records[i].cat = s.cat;
          records[i].date = s.date; records[i].note = (s.note || '').trim();
          break;
        }
      }
    } else {
      records.push({
        id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        type: s.type, amount: cents, cat: s.cat, date: s.date,
        note: (s.note || '').trim(), ts: Date.now()
      });
    }
    state.month = String(s.date).slice(0, 7);
    persist();
    closeSheet();
    render();
    toast(isEdit ? '已更新' : '记好了');
  }

  /* ================= 备份 ================= */
  function doExport() {
    var data = JSON.stringify({
      app: 'xiaozhangben', version: 1,
      exportedAt: new Date().toISOString(), records: records
    }, null, 2);
    var name = '小账本备份-' + todayStr() + '.json';
    try {
      var file = new File([data], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: '小账本备份' }).then(function () {
          toast('已导出');
        }).catch(function () {});
        return;
      }
    } catch (e) {}
    var blob = new Blob([data], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
    toast('已导出');
  }

  function importFile(f) {
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var p = JSON.parse(String(reader.result));
        var arr = Array.isArray(p) ? p : (p.records || []);
        var valid = arr.filter(function (x) {
          return x && x.date && x.amount && (x.type === 'expense' || x.type === 'income');
        }).map(function (x) {
          return {
            id: x.id || ('r' + Math.random().toString(36).slice(2, 10)),
            type: x.type === 'income' ? 'income' : 'expense',
            amount: Math.round(Number(x.amount)) || 0,
            cat: x.cat || 'other',
            date: String(x.date).slice(0, 10),
            note: x.note || '',
            ts: x.ts || Date.now()
          };
        });
        if (!valid.length) { toast('没有可导入的记录'); return; }
        if (!confirm('导入 ' + valid.length + ' 条记录？\n将与现有记录合并。')) return;
        records = records.concat(valid);
        persist(); render(); toast('已导入 ' + valid.length + ' 条');
      } catch (e) { toast('文件格式不对'); }
    };
    reader.readAsText(f);
  }

  /* ================= 交互 ================= */
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, 1700);
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.dataset.act;

    if (act === 'tab') { state.tab = el.dataset.tab; render(); return; }
    if (act === 'month') { state.month = shiftMonth(state.month, +el.dataset.d); render(); return; }
    if (act === 'spseg') { state.statsType = el.dataset.type; render(); return; }
    if (act === 'add') { openSheet(null); return; }
    if (act === 'edit') {
      var id = el.dataset.id;
      for (var i = 0; i < records.length; i++) if (records[i].id === id) { openSheet(records[i]); return; }
      return;
    }
    if (act === 'closeMask') { closeSheet(); return; }
    if (act === 'seg') { state.sheet.type = el.dataset.type; state.sheet.cat = CATS[state.sheet.type][0].id; paintSheet(); return; }
    if (act === 'cat') { state.sheet.cat = el.dataset.cat; paintSheet(); return; }
    if (act === 'key') { press(el.dataset.k); return; }
    if (act === 'save') { saveRecord(); return; }
    if (act === 'del') {
      if (confirm('删除这条记录？')) {
        records = records.filter(function (r) { return r.id !== state.sheet.id; });
        persist(); closeSheet(); render(); toast('已删除');
      }
      return;
    }
    if (act === 'export') { doExport(); return; }
    if (act === 'import') { document.getElementById('fileInput').click(); return; }
    if (act === 'clear') {
      if (confirm('确定清空所有记录？此操作不可撤销。')) {
        records = []; persist(); render(); toast('已清空');
      }
      return;
    }
  });

  document.addEventListener('input', function (e) {
    if (!state.sheet) return;
    if (e.target.id === 'noteInput') state.sheet.note = e.target.value;
    if (e.target.id === 'dateInput') state.sheet.date = e.target.value || state.sheet.date;
  });

  document.addEventListener('change', function (e) {
    if (e.target.id === 'fileInput') {
      importFile(e.target.files && e.target.files[0]);
      e.target.value = '';
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.sheet) closeSheet();
  });

  // 弹出键盘时把输入框滚到可视区，避免被键盘遮住
  document.addEventListener('focusin', function (e) {
    if (e.target && e.target.id === 'noteInput') {
      setTimeout(function () {
        try { e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) {}
      }, 300);
    }
  });

  /* ================= 启动 ================= */
  load();
  render();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }
})();
