/* 本地草稿存储：localStorage 读写 + ID 生成
   静态站点没有后端，所以"新增笔记"分两步：
   1) 浏览器里写 → 存成本地草稿（立刻能在站点中浏览）
   2) 导出 .md → 放进 notes/ → python build.py → 变成正式笔记
*/
(function () {
  'use strict';

  var KEY = 'notes-drafts-v1';

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function write(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      return false; // 隐私模式或配额已满
    }
  }

  /* 标题 → 文件名：保留中文与字母数字，空格转连字符 */
  function slug(title) {
    var s = (title || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\w\u4e00-\u9fa5-]/g, '')
      .replace(/-{2,}/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    return s || 'note';
  }

  function takenIds() {
    var ids = read().map(function (n) { return n.id; });
    (window.NOTES || []).forEach(function (n) { ids.push(n.id); });
    return ids;
  }

  function makeId(title, keepId) {
    var base = slug(title);
    var id = keepId || base;
    var ids = takenIds().filter(function (x) { return x !== keepId; });
    var n = 2;
    while (ids.indexOf(id) !== -1) {
      id = base + '-' + n;
      n += 1;
    }
    return id;
  }

  function normalize(note) {
    return {
      id: note.id,
      title: (note.title || '').trim() || '未命名笔记',
      subtitle: (note.subtitle || '').trim(),
      date: note.date || new Date().toISOString().slice(0, 10),
      tags: (note.tags || []).filter(Boolean),
      summary: (note.summary || '').trim(),
      content: note.content || '',
      updated: note.updated || Date.now()
    };
  }

  var Store = {
    all: function () {
      return read().map(function (n) {
        var o = normalize(n);
        o.local = true;
        return o;
      }).sort(function (a, b) { return b.updated - a.updated; });
    },

    get: function (id) {
      var hit = read().filter(function (n) { return n.id === id; })[0];
      if (!hit) return null;
      var o = normalize(hit);
      o.local = true;
      return o;
    },

    save: function (note) {
      var list = read();
      var clean = normalize(note);
      clean.id = makeId(clean.title, note.id);
      clean.updated = Date.now();

      var i = -1;
      for (var k = 0; k < list.length; k++) {
        if (list[k].id === clean.id || (note.id && list[k].id === note.id)) { i = k; break; }
      }
      if (i >= 0) list[i] = clean; else list.push(clean);

      if (!write(list)) throw new Error('浏览器拒绝写入本地存储');
      return clean;
    },

    remove: function (id) {
      write(read().filter(function (n) { return n.id !== id; }));
    },

    count: function () { return read().length; },

    slug: slug
  };

  window.Store = Store;
})();
