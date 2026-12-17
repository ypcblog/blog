# 安知鱼主题使用手册（hexo-theme-anzhiyu）

> 整理日期：2026-12-17。来源：项目 README（GitHub main 分支，版本 1.7.1）+ 官方文档 https://docs.anheyu.com/ + 教程文章 No.2。
> **本站已安装（2026-12-17，v1.7.1）**：已做第 7 节 1–11 步；改过的配置见第 9 节。

## 0. 项目信息

- 仓库：https://github.com/anzhiyu-c/hexo-theme-anzhiyu （`main` = 稳定版，`dev` = 测试版）
- 文档：https://docs.anheyu.com/ ｜ 预览：https://hexo.anheyu.com/
- 简介：基于 hexo-theme-butterfly 修改的 Hexo 主题，功能多（pjax、暗色模式、本地搜索、评论、AI 摘要、音乐、相册、朋友圈、即刻等）
- 协议：GPL-3.0 ｜ 要求：Hexo ≥ 5.3.0，Node ≥ 10.13.0（本站 Hexo 8 / Node 22，满足）
- 主题配置：`themes/anzhiyu/_config.yml` 有 1300 多行注释，是权威配置说明；官方文档是它的配套讲解。

## 1. 安装（官方三种方式）

### 方式一：Git 克隆（推荐，教程也用这个）

```bash
cd /home/hermes/blog
git clone -b main https://github.com/anzhiyu-c/hexo-theme-anzhiyu.git themes/anzhiyu
npm install hexo-renderer-pug hexo-renderer-stylus --save
```

> 安装插件失败时可换镜像：`--registry=http://registry.npmmirror.com`

### 方式二：下载 Release 压缩包，解压到 `themes/` 并命名 `anzhiyu`
### 方式三：`npm i hexo-theme-anzhiyu`（Hexo 5+，主题在 node_modules，不生成 themes 目录）

### 启用主题

`_config.yml`（站点配置）里改：

```yaml
theme: anzhiyu
```

### 覆盖配置（重要）

```bash
cp -rf ./themes/anzhiyu/_config.yml ./_config.anzhiyu.yml
```

之后**所有主题配置只改根目录的 `_config.anzhiyu.yml`**，不动 themes 里的文件。

规则：
- `_config.anzhiyu.yml` 里存在的键优先级高于主题自带 `_config.yml`；改 `_config.yml` 里同名键无效
- 想覆盖为空也要保留主键（如 `key:` 留空），不能直接删键
- 每次升级主题后，对比 `themes/anzhiyu/_config.yml` 的新增/更名键，手动同步到 `_config.anzhiyu.yml`（release 说明里一般会给 diff）
- 验证覆盖是否生效：`hexo g --debug`

### 本地看效果

```bash
hexo clean && hexo generate && hexo server     # http://localhost:4000
```

### 我们的特殊情况（Cloudflare Workers 构建）

博客源码在 GitHub，线上由 CF 拉仓库构建，所以 **`themes/anzhiyu` 必须进 Git 仓库**，否则线上构建会找不到主题。

做法：克隆后删掉 `themes/anzhiyu/.git`，把主题文件当普通文件提交：

```bash
rm -rf themes/anzhiyu/.git
```

（`themes/anzhiyu` 里带 `.git` 的话，外层仓库会把它当子模块，只记录一个空壳指针。）

## 2. 升级主题

- Git 方式：先把 `themes/anzhiyu` 改名备份 → 重新 clone 新版本（再删 `.git`）→ 对比新旧 `_config.yml` 差异改 `_config.anzhiyu.yml`
- npm 方式：`npm update --save hexo-theme-anzhiyu`
- 全量：删掉 `themes/anzhiyu` 重新安装
- 版本号规则：X=大重构（必看文档）、Y=有大变更（可能改配置）、Z=修 bug（无需动作）

## 3. 页面（type）一览

新建页面命令都是 `hexo new page <名字>`，然后编辑 `source/<名字>/index.md` 的 front-matter 加 `type`：

| 页面 | 路径 | type | 备注 |
| --- | --- | --- | --- |
| 标签 | `source/tags/index.md` | `"tags"` | 建议 `comments: false`、`top_img: false` |
| 分类 | `source/categories/index.md` | `"categories"` | 建议 `aside: false`、`top_img: false` |
| 404 | 无需建页面 | — | 主题配置 `error_404.enable: true`；本地看 `http://localhost:4000/404.html` |
| 友链 | `source/link/index.md` | `"link"` | 另有 `linkPageTop` 配置 |
| 留言板 | `source/comments/index.md` | 用 `envelope_comment`（主题配置） | 见 docs `page/message` |
| 关于 | `source/about/index.md` | `"about"` | |
| 音乐馆 | `source/music/index.md` | `"music"` | 需配 `nav_music`/`music_page_default` |
| 相册 | `source/album/index.md` | `"album"` | 详情页 type: `"album_detail"` |
| 朋友圈 | `source/fcircle/index.md` | `"fcircle"` | 需 `friends_vue` + 后端 API |
| 即刻 | `source/essay/index.md` | `"essay"` | |
| 我的装备 | `source/equipment/index.md` | `"equipment"` | |
| 追番 | `source/bangumis/index.md` | — | 需 `hexo-bilibili-bangumi` 插件 |

文档对应地址：`https://docs.anheyu.com/page/<名字>.html`（tags/classify/404/links/message/about/music/album/fcircle/essay/equipment/bilibili）。

## 4. Front-matter

### 文章（Post）

| 字段 | 说明 |
| --- | --- |
| title / date | 必需 |
| updated | 更新日期 |
| tags / categories / keywords / description | 标签、分类、关键词、摘要 |
| top_img | 文章顶部图 |
| cover | 缩略图（未设 top_img 时用；可 false/留空） |
| comments | 是否显示评论（默认 true） |
| toc / toc_number / toc_style_simple | 目录开关/编号/简洁 |
| copyright 等 | 版权模块：`copyright_author`、`copyright_author_href`、`copyright_url`、`copyright_info` |
| mathjax / katex | 按需加载数学公式（主题配置 per_page: false 时才需写） |
| aplayer | 加载音乐播放器 |
| highlight_shrink | 代码框是否折叠 |
| aside | 是否显示侧边栏 |
| swiper_index | 首页轮播图，数字越小越靠前 |
| top_group_index | 首页右侧卡片组，数字越小越靠前 |
| ai | 文章 AI 摘要 |
| main_color | 文章主色，6 位十六进制如 `#3e5658` |

### 页面（Page）

`title`、`date`、`type`（必需，见上表）、`updated`、`comments`、`description`、`keywords`、`top_img`、`mathjax`、`katex`、`aside`、`aplayer`、`highlight_shrink`、`top_single_background`。

## 5. 常用配置速查（都在 `_config.anzhiyu.yml`）

### 菜单 menu

```yaml
menu:
  文章:
    隧道: /archives/ || anzhiyu-icon-box-archive
    分类: /categories/ || anzhiyu-icon-shapes
    标签: /tags/ || anzhiyu-icon-tags
  友链:
    友人帐: /link/ || anzhiyu-icon-link
    朋友圈: /fcircle/ || anzhiyu-icon-artstation
    留言板: /comments/ || anzhiyu-icon-envelope
```

格式：`路径 || 图标名`，图标可省。菜单文字随意改。

### 其它常用键

| 键 | 作用 |
| --- | --- |
| `nav` | 顶部导航（enable/clock/travelling/menu） |
| `social` | 社交图标：`名称: 链接 || 图标` |
| `avatar` | 头像 img、effect |
| `favicon` | 站点图标 |
| `index_img` / `default_top_img` / `disable_top_img` | 首页大图、默认顶图、全局关顶图 |
| `cover` | 文章封面开关、位置、default_cover |
| `home_top` | 首页顶部文字/分类卡片/轮播/横幅 |
| `post_meta` | 首页与文章页的日期/分类/标签等显示 |
| `index_post_content` | 首页摘要（1=description，2=混合，3=自动截断，false=不显示） |
| `toc` | 目录（post/page/number/expand/style_simple） |
| `post_copyright` | 版权模块（作者、协议、链接、位置） |
| `reward` | 打赏二维码 |
| `wordcount` | 字数统计（需 `npm i hexo-wordcount`，否则报 `wordcount is not a function`） |
| `local_search` | 本地搜索开关/preload/CDN |
| `algolia_search` / `docsearch` | 在线搜索 |
| `mathjax` / `katex` | 数学公式 |
| `comments` | 评论系统（valine/waline/twikoo/artalk/giscus 等） |
| `footer` | 页脚内容 |
| `theme_color` | 主题色/配色 |
| `sidebar` | 侧边栏卡片 |
| `pjax` | 页面无刷新切换（可关） |
| `pwa` | 离线缓存（可关） |
| `diytitle` | 标签页卖萌标题（可关） |
| `rightClickMenu` | 自定义右键菜单（可关） |
| `console` | 控制台打印（可关） |
| `error_404` | 404 页（enable/subtitle/background） |
| `CDN` | `internal_provider` / `third_party_provider`（默认 local / cbd） |

完整清单看 `_config.anzhiyu.yml` 的注释，或 https://docs.anheyu.com/global/base.html、`/global/extra.html`。

### 开启本地搜索（多两步）

```bash
npm install hexo-generator-search --save
```

站点 `_config.yml` 加：

```yaml
search:
  path: search.xml
  field: post
  content: true
```

主题 `_config.anzhiyu.yml`：

```yaml
local_search:
  enable: true
  preload: false
  CDN:
```

（主题用 `config.search.path` 拼搜索文件地址，插件不装=搜索没数据。）

### 字数统计

```bash
npm install hexo-wordcount --save
```

主题配置 `wordcount.enable: true`。

### 首页轮播 / 推荐卡片

文章 front-matter 加 `swiper_index: 1`、`top_group_index: 1`（数字越小越靠前）即可。

## 6. 常见坑（FAQ 精华）

- `wordcount is not a function` → 没装 `hexo-wordcount`
- 页面字体偏大 → 主题按 16 寸 Mac 110% 缩放开发，Ctrl+- 缩浏览器即可
- 改顶部图 → 改 `index_img`（支持 `"background: url() top / cover no-repeat"` 写法）
- 不用 Pjax / PWA / 控制台打印 / 右键菜单 / 卖萌标题 → 对应 `pjax.enable`、`pwa.enable`、`console.enable`、`rightClickMenu.enable`、`diytitle.enable` 设 false
- CDN 慢 → 改底部 `CDN:` 节
- 想加 canonical 等 meta → 主题配置 `inject` 字段
- 每次 `hexo g` / `hexo s` 前先 `hexo clean`；本地结果以 `hexo s` 为准，线上异常先排缓存

## 7. 本站落地步骤（待执行）

1. `cd ~/blog`
2. `git clone -b main https://github.com/anzhiyu-c/hexo-theme-anzhiyu.git themes/anzhiyu`
3. `rm -rf themes/anzhiyu/.git`
4. `npm install hexo-renderer-pug hexo-renderer-stylus --save`
5. `_config.yml` → `theme: anzhiyu`；并加 `search:` 段
6. `npm install hexo-generator-search hexo-wordcount --save`
7. `cp -rf ./themes/anzhiyu/_config.yml ./_config.anzhiyu.yml`
8. 改 `_config.anzhiyu.yml`：作者/头像/菜单/语言、开 `local_search`、`wordcount`、`error_404`，关掉不需要的
9. 建页面：`hexo new page tags`（type: tags）、`hexo new page categories`（type: categories）；按需 about/link 等
10. `hexo clean && hexo generate` 本地过一遍，`hexo server` 看效果
11. `git add -A && git commit && git push` → CF 自动构建
12. 上线后检查 `https://www.520blog.top/`

## 8. 链接

- 项目：https://github.com/anzhiyu-c/hexo-theme-anzhiyu
- 文档：https://docs.anheyu.com/ ，安装：https://docs.anheyu.com/initall.html
- front-matter：https://docs.anheyu.com/page/front-matter.html
- 全局配置：https://docs.anheyu.com/global/base.html ｜ https://docs.anheyu.com/global/extra.html
- FAQ：https://docs.anheyu.com/FAQ.html
- 教程：https://blog.cmliussss.com/p/HexoBlogNo2/

## 9. 本站已改配置记录（2026-12-17 安装时）

在 `_config.anzhiyu.yml` 里改过的地方（其余全是主题默认）：

- `menu`：文章（隧道 /archives/、分类 /categories/、标签 /tags/）、关于（关于本人 /about/）
- `social`：GitHub → https://github.com/ypcblog
- `local_search.enable: true`、`preload: false`（配 hexo-generator-search + `_config.yml` 的 `search:` 段）
- `wordcount.enable: true`（配 hexo-wordcount）
- `home_top.enable: false`（默认内容是作者的，等确定站点栏目前再开）
- `reward.enable: false`（默认是作者收款码）
- `post_copyright.location` 清空（原默认"长沙"）
- `footer.owner.since: 2026`
- 页面：`source/tags/index.md`（type tags）、`source/categories/index.md`（type categories）、`source/about/index.md`（type about）
- `_config.yml`：`theme: anzhiyu`，末尾加 `search:` 段
- 已装依赖：hexo-renderer-pug、hexo-renderer-stylus、hexo-generator-search、hexo-wordcount
- 仍未动：avatar 还是主题默认图；网站副标题/描述、首页顶图、评论系统、访问统计都还是默认/未配

## 10. 本站已开/已关功能（2026-12-17 第二轮，按用户逐项选择）

已开（在 `_config.anzhiyu.yml` 里改成 enable: true / enable 默认值）：
- `nav`：enable true、clock true；nav.menu 两项：网页（博客首页 /、GitHub）→ 项目（本站源码）
- `home_top`：enable true（因为轮播挂在里面）；title=agentblog、subTitle 空、siteText=www.520blog.top、category: []；
  `home_top.swiper.enable: true`，swiper css/js 已本地化到 `source/libs/swiper/`（原 elemecdn 地址本机拉不到）
- `cover`：默认已开（文章设了 cover 才显示；hello-world 用了 `/img/default_cover.jpg` 并加 swiper_index/top_group_index 作演示）
- `toc`、`post_copyright`、`related_post`：默认已开
- 动效：`preloader`（默认）、`canvas_nest`（粒子连线星空）、`click_heart`（点击爱心）
- `mermaid`、`pangu`
- `post_head_ai_description`：gptName 改 agentblog；**`ai` 不是布尔，是摘要文案**：写英文逗号分隔的几句短语，本地模式随机抽一句显示，留空则不显示摘要框（scaffolds/post.md 已留空+注释）
- 阅读体验：`translate`（繁简）、`readmode`、`centerConsole`（中控台）默认已开
- 统计：`cloudflare_analytics: 7437767be4bf4d7dabf7da5f1bd9f9b3`（RUM 站点由 API 建，host=www.520blog.top）
- 页面：`source/link/index.md`（type link，`source/_data/link.yml` 已建但 link_list 空）、`source/fcircle/index.md`（type fcircle，暂空）
- 占位头像：`avatar.img: /img/avatar.svg`（自绘渐变 A，替换掉主题作者的图）；等用户给图再换

已关 / 未开：
- `reward`、`author_status`（先放着）、`mathjax` / `katex`（不要）、`fireworks`（不要）、`peoplecanvas`（关，否则首页顶部不显示文字）
- `comments`：用户选了 twikoo 但部署方式先放着 → `comments.use` 仍为空、`twikoo.envId` 空
- `friends_vue`（朋友圈后端）：先放着，页面建好但没开，开了也是空
- `darkmode` 等其余默认项未动

待办：
- [ ] twikoo 后端（若以后要做：可选 CF Workers+D1 / 腾讯云开发 / Vercel）
- [ ] 用户头像图、站点副标题与描述（`_config.yml` 的 subtitle/description）
- [ ] 朋友圈后端（friends_vue.apiurl；注意 vue_js 也指向 elemecdn，需本地化）
- [ ] home_top 文案换成用户自己的、加分类卡片（`home_top.category`，需先有对应分类）

## 11. 文章模板（scaffolds/post.md，2026-12-17 按用户提供的模板改）

`scaffolds/post.md` 现在是完整 front-matter：
title / date / updated / tags / categories / keywords / description / top_img / comments / cover /
toc / toc_number / toc_style_simple / copyright*（4 个）/ highlight_shrink / aside /
ai（摘要文案，英文逗号分隔短句；留空不显示）/ swiper_index / top_group_index / main_color

与用户给的模板的差异（有意改的）：
- `cover` 留空（原模板填的是别人的图床图 `img.090227.xyz/...`，会每篇都挂别人图）
- `ai` 默认 true（开了 AI 摘要）
- `main_color` 替代原模板的 `background`：这版主题 post 主色读的是 `page.main_color`（head/config_site.pug 的 postMainColor）
- 去掉了 `top:`：主题本身不排序 top，需要额外装 hexo-generator-topindex 才生效，当前没装
- 去掉 `mathjax` / `katex` / `aplayer`（我们没开数学公式，音乐馆没开）
- `swiper_index` / `top_group_index` 留空（不默认把每篇文章都塞进轮播/推荐，需要时自己填 1、2…）

### 模板后半段的两个 HTML 组件

`scaffolds/post.md` 末尾保留了 `.video-container` 视频占位（用户要求，以后可能要放视频）；
`.code-block`（带复制按钮的代码块）没放进 scaffold，
而是把它们的 CSS/JS 全局化一次（放在 `source/css/custom.css`、`source/js/code-block-copy.js`，
通过 `_config.anzhiyu.yml` 的 `inject.head` / `inject.bottom` 引入；原模板里的 `kytx.top` 水印已去掉）。

文章里要用时直接写：

```html
<!-- 视频 -->
<div class="video-container">
  <iframe src="https://player.bilibili.com/player.html?bvid=BVxxxx" allowfullscreen></iframe>
</div>

<!-- 可复制块：data-code 是点了复制的内容，标签中间是显示的内容 -->
<div class="code-block" data-code="要复制的原始内容"><span class="prompt">$</span> 显示的内容</div>
```

（`.code-block` 的 `::before` 保留 macOS 红黄绿三点点缀，`::after` 的水印已删。）

## 12. 2026-12-17 第三轮修正（AI 摘要字段 / 主题遗留内容）

- **`ai` 字段本来就该填摘要文字**，不是布尔：`ai_abstract.js` 里 `postAI = page.ai` 再 `split(",")` 随机抽一句。填 `ai: true` 页面会显示成「true」。已改：文章里填 3 句英文逗号分隔的短语；scaffold 留空+注释。
- 一并关掉/换掉的作者遗留：`nav_music.enable: false`（之前默认加载了作者的网易云歌单，页面底部有播放器）、`aside.card_weixin.enable: false`（作者微信二维码）、`preloader.avatar` → `/img/avatar.svg`、`home_top.banner` 换成自家（tips 空、title agentblog、image /img/default_cover.jpg、link /）、`error_404.background` 清空。
- 代码块样式：`source/js/code-block-copy.js` 会把 `#article-container figure.highlight` 在浏览器端升级成 `.code-block`（mac 三点、标题居中 `www.520blog.top`、右上 📋 复制按钮、shell 加 `$`），文章里照旧写 ``` 围栏即可；`pjax:complete` 后会重跑。
