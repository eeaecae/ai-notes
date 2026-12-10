/* 详情页：正文渲染 + 目录 + 阅读进度 + 上下篇 */
(function () {
  'use strict';

  var NT = window.NT;
  var repoNotes = (window.NOTES || []).slice().sort(function (a, b) {
    return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
  });

  var root = document.getElementById('article');
  var tocEl = document.getElementById('toc');
  var tocNav = document.getElementById('tocNav');
  var pagerEl = document.getElementById('pager');
  var barEl = document.getElementById('progressBar');

  var id = new URLSearchParams(location.search).get('id');
  var idx = repoNotes.findIndex(function (n) { return n.id === id; });
  var localNote = idx === -1 && window.Store ? window.Store.get(id) : null;
  var note = idx >= 0 ? repoNotes[idx] : localNote;
  var isLocal = !!localNote;

  if (!note) {
    root.innerHTML = '<div class="article-head"><h1>没有找到这篇笔记</h1>' +
      '<p class="article-sub">链接可能已失效，或者笔记 ID 拼写有误。也可能是本地草稿被清除了。</p></div>' +
      '<p><a href="index.html">← 返回全部笔记</a></p>';
    pagerEl.innerHTML = '';
    NT.initTheme();
    return;
  }

  var rendered = NT.render(note.content);
  var chars = NT.charCount(note.content);
  var mins = NT.readMinutes(note.content);

  document.title = note.title + ' · 学习笔记';

  var meta = [
    '<span>' + NT.escapeHtml(NT.fmtDate(note.date)) + '</span><i></i>',
    '<span>' + chars.toLocaleString('zh-CN') + ' 字</span><i></i>',
    '<span>约 ' + mins + ' 分钟</span>'
  ].join('');

  var pills = note.tags.map(function (t) {
    return '<span class="pill">' + NT.escapeHtml(t) + '</span>';
  }).join('');

  if (isLocal) pills = '<span class="badge-local">本地草稿 · 未导出</span>' + pills;

  root.innerHTML =
    '<header class="article-head">' +
      '<h1>' + NT.escapeHtml(note.title) + '</h1>' +
      (note.subtitle ? '<p class="article-sub">' + NT.escapeHtml(note.subtitle) + '</p>' : '') +
      '<div class="article-meta">' + meta + pills + '</div>' +
    '</header>' +
    '<div class="prose">' + rendered.html + '</div>';

  /* ---------- 目录 ---------- */
  if (rendered.toc.length >= 2) {
    tocNav.innerHTML = rendered.toc.map(function (h) {
      return '<a class="lv' + h.level + '" href="#' + h.id + '">' + NT.escapeHtml(h.text) + '</a>';
    }).join('');
    tocEl.hidden = false;

    var links = [].slice.call(tocNav.querySelectorAll('a'));
    var heads = links.map(function (a) {
      return document.getElementById(a.getAttribute('href').slice(1));
    });

    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var i = heads.indexOf(en.target);
        links.forEach(function (l, k) { l.classList.toggle('active', k === i); });
      });
    }, { rootMargin: '-84px 0px -72% 0px', threshold: 0 });

    heads.forEach(function (h) { if (h) spy.observe(h); });

    tocNav.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      var target = document.getElementById(a.getAttribute('href').slice(1));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* ---------- 阅读进度 ---------- */
  function onScroll() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? (window.scrollY / h) * 100 : 0;
    barEl.style.width = Math.min(100, Math.max(0, p)) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 上下篇 ---------- */
  if (isLocal) {
    pagerEl.innerHTML = '<a class="prev" href="editor.html?id=' + encodeURIComponent(note.id) + '">' +
      '<span class="dir">本地草稿</span><span class="t">继续编辑这篇笔记</span></a>' +
      '<a class="next" href="editor.html"><span class="dir">新建</span>' +
      '<span class="t">写一篇新笔记</span></a>';
    NT.initTheme();
    return;
  }

  var older = repoNotes[idx + 1];
  var newer = repoNotes[idx - 1];
  var parts = [];
  if (newer) {
    parts.push('<a class="prev" href="note.html?id=' + encodeURIComponent(newer.id) + '">' +
      '<span class="dir">较新</span><span class="t">' + NT.escapeHtml(newer.title) + '</span></a>');
  }
  if (older) {
    parts.push('<a class="next" href="note.html?id=' + encodeURIComponent(older.id) + '">' +
      '<span class="dir">较旧</span><span class="t">' + NT.escapeHtml(older.title) + '</span></a>');
  }
  pagerEl.innerHTML = parts.join('');

  NT.initTheme();
})();
