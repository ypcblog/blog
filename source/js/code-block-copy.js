(function () {
  var SHELL_LANGS = ['bash', 'sh', 'shell', 'zsh', 'console'];

  function addCopyButtons() {
    document.querySelectorAll('.code-block').forEach(function (block) {
      if (block.querySelector('.copy-btn')) return;
      var copyBtn = document.createElement('button');
      copyBtn.className = 'copy-btn';
      copyBtn.type = 'button';
      copyBtn.innerHTML = '📋';
      copyBtn.title = '复制';
      copyBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var textToCopy = block.getAttribute('data-code') || '';
        if (navigator.clipboard) {
          navigator.clipboard.writeText(textToCopy).then(function () {
            copyBtn.innerHTML = '已复制';
            copyBtn.classList.add('copied');
            setTimeout(function () {
              copyBtn.innerHTML = '📋';
              copyBtn.classList.remove('copied');
            }, 2000);
          });
        }
      });
      block.appendChild(copyBtn);
    });
  }

  // 把主题默认的 highlight 代码块升级成 macOS 风格可复制块
  function upgradeHighlightBlocks() {
    var figs = document.querySelectorAll('#article-container figure.highlight');
    figs.forEach(function (fig) {
      var pre = fig.querySelector('td.code pre');
      if (!pre) return;
      var lines = pre.querySelectorAll('.line');
      var text;
      if (lines.length > 0) {
        text = Array.prototype.map.call(lines, function (el) { return el.textContent; }).join('\n');
      } else {
        text = pre.textContent;
      }
      text = text.replace(/\n+$/, '');
      var lang = '';
      fig.classList.forEach(function (c) { if (c !== 'highlight') lang = c; });
      var div = document.createElement('div');
      div.className = 'code-block';
      div.setAttribute('data-code', text);
      if (SHELL_LANGS.indexOf(lang) !== -1) {
        var prompt = document.createElement('span');
        prompt.className = 'prompt';
        prompt.textContent = '$';
        div.appendChild(prompt);
        div.appendChild(document.createTextNode(' ' + text));
      } else {
        div.appendChild(document.createTextNode(text));
      }
      fig.parentNode.replaceChild(div, fig);
    });
  }

  function run() {
    upgradeHighlightBlocks();
    addCopyButtons();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
  setTimeout(run, 100);
  window.addEventListener('pjax:complete', function () { setTimeout(run, 60); });
  document.addEventListener('pjax:complete', function () { setTimeout(run, 60); });
})();
