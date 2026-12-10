/* 编辑器：本地草稿保存 + 实时预览 + 导出 .md */
(function () {
  'use strict';

  var NT = window.NT;
  var Store = window.Store;

  var el = function (id) { return document.getElementById(id); };
  var form = el('form');
  var f = {
    title: el('fTitle'),
    subtitle: el('fSubtitle'),
    date: el('fDate'),
    tags: el('fTags'),
    summary: el('fSummary'),
    content: el('fContent')
  };
  var preview = el('preview');
  var previewMeta = el('previewMeta');
  var draftIdEl = el('draftId');
  var notice = el('saveNotice');
  var saveText = el('saveText');
  var btnView = el('btnView');
  var btnDelete = el('btnDelete');
  var draftsEl = el('drafts');
  var draftList = el('draftList');
  var draftCount = el('draftCount');

  var currentId = new URLSearchParams(location.search).get('id');
  var dirty = false;

  /* ---------- 初始值 ---------- */
  function today() {
    var d = new Date();
    var m = ('0' + (d.getMonth() + 1)).slice(-2);
    var day = ('0' + d.getDate()).slice(-2);
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function setStatus(text, kind) {
    notice.hidden = false;
    notice.className = 'notice' + (kind ? ' is-' + kind : '');
    saveText.textContent = text;
  }

  function fill(note) {
    f.title.value = note.title || '';
    f.subtitle.value = note.subtitle || '';
    f.date.value = note.date || today();
    f.tags.value = (note.tags || []).join(', ');
    f.summary.value = note.summary || '';
    f.content.value = note.content || '';
  }

  var existing = currentId ? Store.get(currentId) : null;
  if (existing) {
    fill(existing);
    el('editorTitle').textContent = '编辑草稿';
    document.title = existing.title + ' · 编辑';
    btnDelete.hidden = false;
    btnView.hidden = false;
    btnView.href = 'note.html?id=' + encodeURIComponent(existing.id);
    draftIdEl.textContent = 'ID · ' + existing.id;
    setStatus('编辑中，改动尚未保存', 'idle');
  } else {
    currentId = null;
    f.date.value = today();
    setStatus('新建笔记，尚未保存', 'idle');
  }

  /* ---------- 预览 ---------- */
  var timer;
  function renderPreview() {
    var text = f.content.value;
    if (!text.trim()) {
      preview.innerHTML = '<p class="preview-empty">正文为空。左边写，这里会实时渲染。</p>';
      previewMeta.textContent = '0 字';
      return;
    }
    var out = NT.render(text);
    preview.innerHTML = out.html;
    previewMeta.textContent = NT.charCount(text).toLocaleString('zh-CN') + ' 字 · 约 ' +
      NT.readMinutes(text) + ' 分钟';
  }

  function schedulePreview() {
    clearTimeout(timer);
    timer = setTimeout(renderPreview, 140);
  }

  /* ---------- 表单读取 ---------- */
  function readForm() {
    return {
      id: currentId || undefined,
      title: f.title.value,
      subtitle: f.subtitle.value,
      date: f.date.value || today(),
      tags: f.tags.value.split(/[,，、]/).map(function (t) { return t.trim(); }).filter(Boolean),
      summary: f.summary.value,
      content: f.content.value
    };
  }

  /* ---------- 保存 ---------- */
  function save(silent) {
    var data = readForm();
    if (!data.title.trim() && !data.content.trim()) {
      setStatus('标题和正文都是空的，还没什么可保存', 'warn');
      f.title.focus();
      return null;
    }

    var saved;
    try {
      saved = Store.save(data);
    } catch (e) {
      setStatus('保存失败：' + e.message + '（换个浏览器或关掉隐私模式试试）', 'warn');
      return null;
    }

    var isNew = !currentId;
    currentId = saved.id;
    dirty = false;

    var t = new Date();
    setStatus('已保存 ' + ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2) +
      (silent ? '' : '（本地草稿）'), 'ok');

    draftIdEl.textContent = 'ID · ' + saved.id;
    btnDelete.hidden = false;
    btnView.hidden = false;
    btnView.href = 'note.html?id=' + encodeURIComponent(saved.id);
    el('editorTitle').textContent = '编辑草稿';
    document.title = saved.title + ' · 编辑';

    if (isNew) {
      history.replaceState(null, '', 'editor.html?id=' + encodeURIComponent(saved.id));
    }
    renderDrafts();
    return saved;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    save(false);
  });

  [f.title, f.subtitle, f.date, f.tags, f.summary, f.content].forEach(function (input) {
    input.addEventListener('input', function () {
      if (!dirty) {
        dirty = true;
        setStatus('有未保存的更改', 'idle');
      }
      if (input === f.content) schedulePreview();
    });
  });

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      save(false);
    }
  });

  window.addEventListener('beforeunload', function (e) {
    if (!dirty) return;
    e.preventDefault();
    e.returnValue = '';
  });

  /* ---------- 导出 .md ---------- */
  function toMarkdown(n) {
    var lines = ['---', 'title: ' + n.title];
    if (n.subtitle) lines.push('subtitle: ' + n.subtitle);
    lines.push('date: ' + n.date);
    if (n.tags.length) lines.push('tags: ' + n.tags.join(', '));
    if (n.summary) lines.push('summary: ' + n.summary);
    lines.push('---', '', n.content.replace(/^\n+/, ''));
    return lines.join('\n');
  }

  el('btnExport').addEventListener('click', function () {
    var data = readForm();
    if (!data.title.trim() && !data.content.trim()) {
      setStatus('还没有内容可以导出', 'warn');
      return;
    }
    if (!data.summary) {
      data.summary = NT.plain(data.content).replace(/\s+/g, ' ').slice(0, 90);
    }
    if (!currentId) save(true);

    var id = currentId || Store.slug(data.title);
    var text = toMarkdown({
      title: data.title.trim() || '未命名笔记',
      subtitle: data.subtitle.trim(),
      date: data.date,
      tags: data.tags,
      summary: data.summary.trim(),
      content: data.content
    });

    var blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = id + '.md';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);

    setStatus('已导出 ' + id + '.md —— 放进 notes/ 后运行 python build.py', 'ok');
  });

  /* ---------- 删除 ---------- */
  btnDelete.addEventListener('click', function () {
    if (!currentId) return;
    if (!confirm('删除这篇本地草稿？此操作不可撤销（已导出的 .md 文件不受影响）。')) return;
    Store.remove(currentId);
    currentId = null;
    dirty = false;
    fill({ date: today() });
    btnDelete.hidden = true;
    btnView.hidden = true;
    draftIdEl.textContent = '';
    el('editorTitle').textContent = '写一篇笔记';
    document.title = '写笔记 · 学习笔记';
    history.replaceState(null, '', 'editor.html');
    renderPreview();
    renderDrafts();
    setStatus('草稿已删除', 'idle');
  });

  /* ---------- 草稿列表 ---------- */
  function renderDrafts() {
    var list = Store.all();
    draftCount.textContent = list.length ? '（' + list.length + '）' : '';
    draftsEl.hidden = list.length === 0;

    draftList.innerHTML = list.map(function (n) {
      var stamp = new Date(n.updated);
      var when = ('0' + stamp.getHours()).slice(-2) + ':' + ('0' + stamp.getMinutes()).slice(-2);
      return '<div class="draft' + (n.id === currentId ? ' is-current' : '') + '">' +
        '<div class="draft-main">' +
          '<a class="draft-title" href="note.html?id=' + encodeURIComponent(n.id) + '">' +
            NT.escapeHtml(n.title) + '</a>' +
          '<div class="draft-meta">' + NT.escapeHtml(NT.fmtDate(n.date)) +
            ' · 更新于 ' + when + ' · ' + NT.charCount(n.content).toLocaleString('zh-CN') + ' 字</div>' +
        '</div>' +
        '<div class="draft-actions">' +
          '<a class="btn btn-sm" href="editor.html?id=' + encodeURIComponent(n.id) + '">编辑</a>' +
          '<button class="btn btn-sm btn-danger" type="button" data-del="' +
            NT.escapeHtml(n.id) + '">删除</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  draftList.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-del]');
    if (!btn) return;
    var id = btn.dataset.del;
    if (!confirm('删除这篇本地草稿？')) return;
    Store.remove(id);
    if (id === currentId) {
      currentId = null;
      btnDelete.hidden = true;
      btnView.hidden = true;
      draftIdEl.textContent = '';
      history.replaceState(null, '', 'editor.html');
    }
    renderDrafts();
    setStatus('草稿已删除', 'idle');
  });

  NT.initTheme();
  renderPreview();
  renderDrafts();
})();
