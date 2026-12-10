/* 列表页：搜索 + 标签筛选 + 统计 */
(function () {
  'use strict';

  var NT = window.NT;

  /* 正式笔记（notes.js）+ 本地草稿（localStorage）合并展示 */
  var localNotes = window.Store ? window.Store.all() : [];
  var notes = (window.NOTES || []).concat(localNotes).sort(function (a, b) {
    return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
  });

  /* 摘要兜底：没写摘要就取正文开头 */
  notes.forEach(function (n) {
    if (!n.summary) n.summary = NT.plain(n.content).replace(/\s+/g, ' ').slice(0, 90);
  });

  /* 预计算检索字段 */
  notes.forEach(function (n) {
    n._plain = NT.plain(n.content).toLowerCase();
    n._chars = NT.charCount(n.content);
    n._min = NT.readMinutes(n.content);
    n._hay = (n.title + ' ' + n.subtitle + ' ' + n.tags.join(' ') + ' ' + n._plain).toLowerCase();
  });

  var listEl = document.getElementById('list');
  var tagsEl = document.getElementById('tags');
  var inputEl = document.getElementById('search');
  var emptyEl = document.getElementById('empty');
  var statsEl = document.getElementById('stats');

  var state = { q: '', tag: '全部' };

  /* ---------- 顶部统计 ---------- */
  (function renderStats() {
    var chars = notes.reduce(function (s, n) { return s + n._chars; }, 0);
    var tagSet = {};
    notes.forEach(function (n) { n.tags.forEach(function (t) { tagSet[t] = 1; }); });
    var latest = notes[0] ? NT.fmtDate(notes[0].date) : '';
    statsEl.innerHTML = [
      notes.length + ' 篇笔记',
      '约 ' + chars.toLocaleString('zh-CN') + ' 字',
      Object.keys(tagSet).length + ' 个标签',
      latest ? '最近更新 ' + latest : ''
    ].filter(Boolean).map(function (t) { return '<span>' + NT.escapeHtml(t) + '</span>'; }).join('');

    var tc = document.getElementById('topCount');
    if (tc) tc.textContent = notes.length + ' 篇';
  })();

  /* ---------- 标签筛选 ---------- */
  (function renderTags() {
    var count = {};
    notes.forEach(function (n) { n.tags.forEach(function (t) { count[t] = (count[t] || 0) + 1; }); });
    var tags = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; });
    var all = ['全部'].concat(tags);

    tagsEl.innerHTML = all.map(function (t) {
      var label = t === '全部' ? '全部' : t + ' · ' + count[t];
      return '<button class="chip" type="button" data-tag="' + NT.escapeHtml(t) + '" aria-pressed="' +
        (t === state.tag) + '">' + NT.escapeHtml(label) + '</button>';
    }).join('');

    tagsEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.chip');
      if (!btn) return;
      state.tag = btn.dataset.tag;
      [].forEach.call(tagsEl.children, function (c) {
        c.setAttribute('aria-pressed', String(c.dataset.tag === state.tag));
      });
      paint();
    });
  })();

  /* ---------- 渲染 ---------- */
  function cardHTML(n, q) {
    var title = q ? NT.highlight(n.title, q) : NT.escapeHtml(n.title);
    var summary = q ? NT.highlight(n.summary, q) : NT.escapeHtml(n.summary);
    var tags = n.tags.map(function (t) {
      return '<span class="pill">' + NT.escapeHtml(t) + '</span>';
    }).join('');

    if (n.local) tags = '<span class="badge-local">本地草稿</span>' + tags;

    return '<a class="card" href="note.html?id=' + encodeURIComponent(n.id) + '">' +
      '<div class="card-meta">' +
        '<span>' + NT.escapeHtml(NT.fmtDate(n.date)) + '</span><i></i>' +
        '<span>' + n._chars.toLocaleString('zh-CN') + ' 字</span><i></i>' +
        '<span>约 ' + n._min + ' 分钟</span>' +
      '</div>' +
      '<h2>' + title + '</h2>' +
      '<p>' + summary + '</p>' +
      '<div class="card-tags">' + tags + '</div>' +
    '</a>';
  }

  function paint() {
    var q = state.q.trim().toLowerCase();
    var hit = notes.filter(function (n) {
      if (state.tag !== '全部' && n.tags.indexOf(state.tag) === -1) return false;
      if (!q) return true;
      return n._hay.indexOf(q) !== -1;
    });

    listEl.innerHTML = hit.map(function (n) { return cardHTML(n, state.q.trim()); }).join('');
    emptyEl.hidden = hit.length > 0;
  }

  /* ---------- 搜索 ---------- */
  var timer;
  inputEl.addEventListener('input', function () {
    clearTimeout(timer);
    var v = inputEl.value;
    timer = setTimeout(function () {
      state.q = v;
      paint();
    }, 90);
  });

  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing) {
      e.preventDefault();
      inputEl.focus();
    } else if (e.key === 'Escape' && document.activeElement === inputEl) {
      inputEl.value = '';
      state.q = '';
      paint();
      inputEl.blur();
    }
  });

  /* ---------- 本地草稿提示 ---------- */
  (function localNotice() {
    var box = document.getElementById('localNotice');
    var txt = document.getElementById('localNoticeText');
    if (!box || !txt || !localNotes.length) return;
    box.hidden = false;
    txt.textContent = '本站有 ' + localNotes.length +
      ' 篇只存在这台浏览器里的草稿，别人看不到。导出 .md 放进 notes/ 才会变成正式笔记。';
  })();

  NT.initTheme();
  paint();
})();
