(function () {
  function addCopyButtons() {
    document.querySelectorAll('.code-block').forEach(function (block) {
      if (block.querySelector('.copy-btn')) return;
      var copyBtn = document.createElement('button');
      copyBtn.className = 'copy-btn';
      copyBtn.innerHTML = '📋';
      copyBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var textToCopy = block.getAttribute('data-code');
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
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addCopyButtons);
  } else {
    addCopyButtons();
  }
  setTimeout(addCopyButtons, 100);
  if (window.pjax && typeof window.pjax.on === 'function') {
    // pjax 切换后重新挂按钮
    document.addEventListener('pjax:complete', function () { setTimeout(addCopyButtons, 100); });
  }
})();
