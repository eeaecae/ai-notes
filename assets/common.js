/* 公共工具：主题切换 + 极简 Markdown 渲染 + 文本统计 */
(function () {
  'use strict';

  /* ---------- 主题 ---------- */
  function initTheme() {
    var btn = document.getElementById('themeBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var cur = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      var next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('notes-theme', next); } catch (e) {}
    });
  }

  /* ---------- 基础工具 ---------- */
  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /* 去 Markdown 标记，用于搜索与字数统计 */
  function plain(md) {
    return md
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/~~~[\s\S]*?~~~/g, ' ')
      .replace(/`[^`]*`/g, ' ')
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/^\s{0,3}[>#]+/gm, ' ')
      .replace(/[*_~]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function charCount(md) {
    return plain(md).replace(/\s/g, '').length;
  }

  function readMinutes(md) {
    var t = plain(md);
    var cjk = (t.match(/[\u4e00-\u9fa5]/g) || []).length;
    var words = (t.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[A-Za-z0-9_]+/g) || []).length;
    return Math.max(1, Math.round(cjk / 380 + words / 210));
  }

  function fmtDate(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    if (p.length < 3) return iso;
    return p[0] + ' 年 ' + Number(p[1]) + ' 月 ' + Number(p[2]) + ' 日';
  }

  /* ---------- 行内语法 ---------- */
  function inline(text) {
    var parts = String(text).split(/(`[^`]+`)/g);
    return parts.map(function (p) {
      if (p.length > 2 && p.charAt(0) === '`' && p.charAt(p.length - 1) === '`') {
        return '<code>' + escapeHtml(p.slice(1, -1)) + '</code>';
      }
      var s = escapeHtml(p);
      s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,
        '<a href="$2" target="_blank" rel="noopener">$1</a>');
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
      return s;
    }).join('');
  }

  /* ---------- 块级语法 ---------- */
  var RE_FENCE = /^\s{0,3}(```|~~~)\s*([A-Za-z0-9_+#.-]*)\s*$/;
  var RE_H = /^(#{1,4})\s+(.*?)\s*#*\s*$/;
  var RE_UL = /^\s{0,3}[-*+]\s+(.*)$/;
  var RE_OL = /^\s{0,3}\d+[.)]\s+(.*)$/;
  var RE_HR = /^\s{0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/;
  var RE_QUOTE = /^\s{0,3}>\s?/;

  function render(md) {
    var lines = String(md).replace(/\r\n?/g, '\n').split('\n');
    var out = [];
    var toc = [];
    var i = 0;
    var sec = 0;

    while (i < lines.length) {
      var line = lines[i];

      if (/^\s*$/.test(line)) { i++; continue; }

      /* 代码块 */
      var mf = line.match(RE_FENCE);
      if (mf) {
        var fence = mf[1];
        var lang = mf[2];
        var buf = [];
        i++;
        while (i < lines.length && lines[i].indexOf(fence) !== 0) { buf.push(lines[i]); i++; }
        i++;
        out.push('<pre><code' + (lang ? ' data-lang="' + escapeHtml(lang) + '"' : '') + '>' +
          escapeHtml(buf.join('\n')) + '</code></pre>');
        continue;
      }

      /* 标题 */
      var mh = line.match(RE_H);
      if (mh) {
        var lv = mh[1].length;
        var id = 'sec-' + (sec++);
        var text = mh[2];
        if (lv === 2 || lv === 3) toc.push({ level: lv, text: plain(text), id: id });
        out.push('<h' + lv + ' id="' + id + '">' + inline(text) + '</h' + lv + '>');
        i++;
        continue;
      }

      /* 引用 */
      if (RE_QUOTE.test(line)) {
        var qbuf = [];
        while (i < lines.length && RE_QUOTE.test(lines[i])) {
          qbuf.push(lines[i].replace(RE_QUOTE, ''));
          i++;
        }
        out.push('<blockquote>' + render(qbuf.join('\n')).html + '</blockquote>');
        continue;
      }

      /* 分隔线 */
      if (RE_HR.test(line)) { out.push('<hr>'); i++; continue; }

      /* 列表 */
      if (RE_UL.test(line) || RE_OL.test(line)) {
        var ordered = RE_OL.test(line);
        var re = ordered ? RE_OL : RE_UL;
        var items = [];
        while (i < lines.length) {
          var mi = lines[i].match(re);
          if (!mi) break;
          items.push(mi[1]);
          i++;
          /* 缩进的续行并入上一项 */
          while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !re.test(lines[i])) {
            items[items.length - 1] += ' ' + lines[i].trim();
            i++;
          }
        }
        var tag = ordered ? 'ol' : 'ul';
        out.push('<' + tag + '>' + items.map(function (t) {
          return '<li>' + inline(t) + '</li>';
        }).join('') + '</' + tag + '>');
        continue;
      }

      /* 段落 */
      var pbuf = [];
      while (i < lines.length && !/^\s*$/.test(lines[i]) &&
             !RE_H.test(lines[i]) && !RE_FENCE.test(lines[i]) &&
             !RE_QUOTE.test(lines[i]) && !RE_UL.test(lines[i]) &&
             !RE_OL.test(lines[i]) && !RE_HR.test(lines[i])) {
        pbuf.push(lines[i]);
        i++;
      }
      out.push('<p>' + inline(pbuf.join(' ')) + '</p>');
    }

    return { html: out.join('\n'), toc: toc };
  }

  /* 搜索高亮：先转义，再包 mark */
  function highlight(text, q) {
    var safe = escapeHtml(text);
    if (!q) return safe;
    return safe.replace(new RegExp('(' + escapeRe(escapeHtml(q)) + ')', 'gi'), '<mark>$1</mark>');
  }

  window.NT = {
    initTheme: initTheme,
    escapeHtml: escapeHtml,
    plain: plain,
    charCount: charCount,
    readMinutes: readMinutes,
    fmtDate: fmtDate,
    render: render,
    highlight: highlight
  };
})();
