const fs = require('fs');
const path = require('path');
hexo.extend.filter.register('after_generate', function () {
  const src = path.join(hexo.source_dir, '_headers');
  const dst = path.join(hexo.public_dir, '_headers');
  if (fs.existsSync(src)) {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
});
