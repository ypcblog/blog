(function () {
  'use strict';
  var overlay = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function clean(s) { return (s || '').replace(/\s+/g, ' ').trim(); }

  function getArticle() { return document.getElementById('article-container'); }

  function collect(tag) {
    var article = getArticle();
    if (!article) return { items: [], total: 0 };
    var headings = Array.prototype.slice.call(article.querySelectorAll('h2'));
    var tables = Array.prototype.slice.call(article.querySelectorAll('table')).filter(function (t) {
      return t.tHead && /对比竞品/.test(t.tHead.textContent);
    });
    var all = [];
    tables.forEach(function (table) {
      var cat = '';
      for (var i = 0; i < headings.length; i++) {
        if (headings[i].compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING) {
          cat = clean(headings[i].textContent).replace(/^[一二三四五六七八九十]+、\s*/, '');
        }
      }
      var body = table.tBodies[0];
      if (!body) return;
      Array.prototype.forEach.call(body.rows, function (tr) {
        var c = tr.cells;
        if (c.length < 6) return;
        var tags = Array.prototype.slice.call(c[2].querySelectorAll('a')).map(function (a) { return clean(a.textContent); });
        var link = c[0].querySelector('a');
        all.push({
          category: cat,
          name: clean(c[0].textContent),
          url: link ? link.href : '',
          star: clean(c[1].textContent),
          tags: tags,
          what: clean(c[3].textContent),
          compare: clean(c[4].textContent),
          verdict: clean(c[5].textContent)
        });
      });
    });
    var items = all.filter(function (it) { return it.tags.indexOf(tag) !== -1; });
    return { items: items, total: all.length };
  }

  function tagChip(t, cls) {
    var slug = encodeURIComponent(t.toLowerCase().replace(/\s+/g, '-'));
    return '<a class="ptag-chip ' + (cls || '') + '" href="#tag-' + slug + '">#' + esc(t) + '</a>';
  }

  function render(tag) {
    var data = collect(tag);
    var cats = {};
    data.items.forEach(function (it) { if (it.category) cats[it.category] = 1; });
    var cards = data.items.map(function (it) {
      return '<article class="ptag-card">' +
        '<div class="ptag-card-top"><span class="ptag-cat">' + esc(it.category) + '</span><span class="ptag-star">★ ' + esc(it.star) + '</span></div>' +
        '<h4><a href="' + esc(it.url) + '" target="_blank" rel="noopener">' + esc(it.name) + ' ↗</a></h4>' +
        '<p class="ptag-what">' + esc(it.what) + '</p>' +
        '<p class="ptag-compare">' + esc(it.compare) + '</p>' +
        '<div class="ptag-card-foot"><span class="ptag-verdict">' + esc(it.verdict) + '</span><span class="ptag-tags">' +
        it.tags.map(function (t) { return tagChip(t, t === tag ? 'is-active' : ''); }).join('') + '</span></div>' +
        '</article>';
    }).join('');
    if (!data.items.length) cards = '<p class="ptag-empty">这个标签下暂时没有项目。</p>';
    return '<div class="ptag-modal" role="dialog" aria-modal="true" aria-label="标签筛选">' +
      '<header class="ptag-head">' +
        '<div><div class="ptag-kicker">TAG</div><h3>#' + esc(tag) + '</h3>' +
        '<p>共 ' + data.items.length + ' 个项目' + (Object.keys(cats).length ? '，分布在 ' + Object.keys(cats).length + ' 个分类' : '') + '</p></div>' +
        '<button type="button" class="ptag-close" aria-label="关闭">× 关闭</button>' +
      '</header>' +
      '<div class="ptag-list">' + cards + '</div>' +
      '<footer class="ptag-foot">点击卡片上的其他标签可继续筛选 · 点项目名去 GitHub</footer>' +
    '</div>';
  }

  function open(tag) {
    close();
    overlay = document.createElement('div');
    overlay.className = 'ptag-overlay';
    overlay.innerHTML = render(tag);
    document.body.appendChild(overlay);
    document.body.classList.add('ptag-open');
    var modal = overlay.querySelector('.ptag-modal');
    if (modal) modal.scrollTop = 0;
  }

  function close() {
    if (overlay) { overlay.remove(); overlay = null; }
    document.body.classList.remove('ptag-open');
  }

  document.addEventListener('click', function (e) {
    var tagLink = e.target.closest ? e.target.closest('a[href^="#tag-"]') : null;
    if (tagLink) {
      e.preventDefault();
      open(clean(tagLink.textContent).replace(/^#/, ''));
      return;
    }
    if (overlay && (e.target === overlay || e.target.closest('.ptag-close'))) close();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });

  document.addEventListener('pjax:send', close);
  document.addEventListener('pjax:complete', close);
})();
