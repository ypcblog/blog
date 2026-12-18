# agentblog 操作手册

> 源码目录：`/home/hermes/blog`（在 500G 盘 /dev/vdb1 上）。
> 链路就一句话：写 md → 生成网页 → `git push` → Cloudflare 自动构建上线。

## 1. 现状

| 项 | 值 |
| --- | --- |
| Hexo | 8.x（`package.json`），hexo-cli 4.3.2，node 22.20.0 |
| 源码仓库 | https://github.com/ypcblog/blog （公开，`main` 分支 = Hexo 源码） |
| 托管 | Cloudflare Workers 静态资源，项目名 `agentblog` |
| 目录约定 | `source/_posts/` 放文章，`source/img/posts/` 放旧图（新图上传图床，见 §2 图片） |
| 站点信息 | `_config.yml`（title / author / language / timezone / url） |
| 主题 | 安知鱼 anzhiyu v1.7.1（themes/anzhiyu，已删 .git 直接入库；主题配置在根目录 `_config.anzhiyu.yml`） |
| 对外网址 | https://www.520blog.top （canonical）；`520blog.top` 也直接通了（AAAA 100:: 代理 + Worker 路由） |
| Cloudflare | 账号 `Ypc1218@gmail.com's Account`（id ca37ce9aad63d38c199e54ccfd7014ba）；zone `520blog.top` id 7c9d7213057dba27620d263b24d18d42；API 令牌在 `~/.config/cloudflare/token`（chmod 600，不进仓库/备份） |

## 2. 日常操作

### 写一篇新文章

```bash
cd /home/hermes/blog
hexo new "文章标题"          # 生成 source/_posts/文章标题.md
```

编辑生成的文件，开头是 front-matter：

```yaml
---
title: 文章标题
date: 2026-12-17 18:00:00
tags: [标签1, 标签2]
categories: 分类
description: 一句话摘要
---
```

本地预览：

```bash
hexo clean && hexo generate && hexo server   # 打开 http://localhost:4000
```

### 发布上线

```bash
cd /home/hermes/blog
hexo clean && hexo generate
git add -A && git commit -m "post: 文章标题"
git push
```

推完等 1–2 分钟 Cloudflare 自动构建（日志：CF 后台 → Workers → agentblog → 部署）。
**不用 `hexo d` / `hexo deploy`**，GitHub 只当代码仓库。

### 新建独立页面（关于 / 友链）

```bash
hexo new page about          # 生成 source/about/index.md
```

### 改站点信息

编辑 `_config.yml`：

- `title` 站名，`subtitle` 副标题，`description` 描述，`keywords` 关键词
- `author` 作者，`language: zh-CN`，`timezone: Asia/Shanghai`
- `url` 必须是**正式访问的域名**（https 开头、末尾不带 `/`），改完要重新 push

### 图片（CloudFlare-ImgBed 图床，2026-12-17 起）

图床：`https://image.kytx.top`（CloudFlare-ImgBed，另一个 CF 账户部署，R2 渠道 `R2_env`）。

**目录约定（固定）**
- 根目录 `520blog/` → 每篇文章一个子目录（用**文章标题文字**，中文+字母+数字+`-`，不带空格/标点）
  - 例：`520blog/0元搭Hexo博客-GitHub-Cloudflare-Workers全流程/`
- 图片命名：`图一-<意思>`、`图二-<意思>`… 与正文图注「图 N」一一对应；封面叫 `封面-<短标题>`

```bash
~/tools/imgbed-upload.sh <本地图片> "<文章名>" "<图片名(不含扩展名)>"
# 例：~/tools/imgbed-upload.sh a.jpg "0元搭Hexo博客-GitHub-Cloudflare-Workers全流程" "图一-技术选型"
# → https://image.kytx.top/file/520blog/0元搭Hexo博客-GitHub-Cloudflare-Workers全流程/图一-技术选型.jpg
```

- 凭据：`~/.config/imgbed/url`、`~/.config/imgbed/token`（600，**绝不进仓库**）
- 脚本会先把文章名/图片名规整成 中文+字母+数字+`-`（图床服务端会替换空格、`+`、半角括号/冒号等字符，所以务必用脚本规整后的名字，别带标点）
- 文章里 `![](返回链接)`、front-matter `cover:` 直接填链接；图床返回 200、`cache-control` 30 天
- 删错图：`curl -H "Authorization: Bearer $(cat ~/.config/imgbed/token)" "https://image.kytx.top/api/manage/delete/<目录>/<文件名>"`
- 接口文档：https://cfbed.sanyue.de/api/upload.html ；`source/img/posts/` 旧图留作备份，新图统一走图床

## 3. Cloudflare 构建配置备忘（Workers Builds）

- Git 存储库：`ypcblog/blog`，生产分支 `main`
- **根目录：留空**（它是构建时的工作目录，不是输出目录）
- 构建命令：`npm run build`（= package.json 的 `build` 脚本 → `hexo generate`；依赖自动装）
- 部署命令：`npx wrangler deploy`
- `wrangler.toml`：`name = "agentblog"`，`assets = { directory = "./public" }`
- 绑自定义域名：Workers → agentblog → 设置 → 域和路由 → 添加自定义域；DNS 在 CF 时记录自动加
- 坑：根目录填 `/public` 会报 `Failed: root directory not found`（public 是生成的、被 .gitignore 排除，不在仓库里）
- 坑：提示"API 令牌不可用"→ 点"创建新令牌"或重新连接仓库

## 4. 为什么不启用 GitHub Pages

仓库叫 `blog`，不叫 `ypcblog.github.io`。GitHub Pages 只能挂在 `ypcblog.github.io/blog/` 子路径下，
以后自定义域名绑到 Cloudflare 是在根路径，两边路径对不上（改名成 `ypcblog.github.io` 才没这问题）。
所以不开，GitHub 只存代码。

## 5. 本机 / 账号要点

- 仓库内 git 身份：`ypcblog` / `ypcblog@users.noreply.github.com`
- SSH 私钥：`~/.ssh/id_ed25519_hexo`（公钥已加到 GitHub 账号 ypcblog）
- 本机系统 ssh 配置有权限 bug，git 已全局设置：
  `core.sshCommand = ssh -F /dev/null -i /home/hermes/.ssh/id_ed25519_hexo -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new`
- `public/`、`node_modules/` 被 `.gitignore` 排除；**源码只在 `main` 分支**，push 即备份到 GitHub
- 检查远端有没有收到：
  `curl -s https://api.github.com/repos/ypcblog/blog/commits?per_page=1 | python3 -c "import json,sys;print(json.load(sys.stdin)[0]['commit']['message'])"`

## 5.1 主题美化

安知鱼主题手册见 [docs/anzhiyu.md](docs/anzhiyu.md)（安装、页面 type、front-matter、配置速查、坑、落地步骤）。

正文强调规范：行内 code = 浅蓝小标签（`rgba(66,90,239,.10)` 底 / `#2f4ad8` 字 / 字重 500），加粗 = 主题蓝 `var(--anzhiyu-lighttext)`；别用浅灰 code（不显眼）也别回到全蓝底白字（太密）。密度阈值和检查脚本见 skill `blog-writing` §4 3.5 → `scripts/typography_density.py`；改 `custom.css` 记得给 inject 链接换 `?v=`。

## 6. 待办

- [x] Cloudflare：根目录清空 + API 令牌 → 部署成功
- [x] 绑自定义域 www.520blog.top，`_config.yml` 的 `url` 已改
- [x] apex `520blog.top`：AAAA 100:: 代理记录 + Worker 路由 `520blog.top/*` → agentblog（2026-12-17）
- [x] 换安知鱼主题（2026-12-17，本地搜索/字数统计/标签/分类/关于页已建）

## 写文章用的 skill（2026-12-17）

写/改/发博客走 skill `blog-writing`（定主题→调研→搜集→整理→润色排版配图→发布）。
排版/配图来自 https://github.com/JimLiu/baoyu-skills ，文风/大纲/SEO/核查来自 https://github.com/AgriciDaniel/claude-blog （均 MIT）。

图片生成后端：sub2（`https://sub2api.kytx.top/v1`，`gpt-image-2.6-flare` / `gpt-image-2.6-sunburst`）；出图后 `~/tools/imgbed-upload.sh` 传图床拿外链；Hermes `image_gen` 已配（provider openai），`baoyu-image-gen` 用 `--provider openai --model gpt-image-2.6-flare` + `OPENAI_BASE_URL`/`OPENAI_API_KEY=$SUB2API_API_KEY`。

## 文章内项目标签筛选（2026-12-18）

`source/js/project-tags.js` 已全局注入（`_config.anzhiyu.yml` 的 `inject.bottom`）。文章里的表格只要表头含「对比竞品」、第 3 列是标签链接 `[标签](#tag-xxx)`，点击标签就会弹出筛选层列出全部同标签项目（纯前端 DOM 统计，无需后端）。样式在 `source/css/custom.css` 的 `.ptag-*`（`?v=20261218b`）；标签词表要跨项目复用，否则点开只有一个项目。

## 性能（2026-12-18）

- 主题第三方脚本本地化：`CDN.third_party_provider: local`，文件在 `source/pluginsSrc/`（按 `themes/anzhiyu/plugins.yml` 的 name/file 下载），`_config.yml` 的 `skip_render` 含 `pluginsSrc/**`；硬编码的 `qrcode.min.js` 也改本地。
- 特效全部保留（宇宙粒子、点击爱心、canvas 线条、pace 预加载、天气小部件、控制台彩蛋、音乐注入、二维码）：曾为提速关闭，用户反对后已恢复；恢复所需插件（dark.js、pace、progress_bar、APlayer/Meting、canvas-nest、click-heart、pangu、accesskey）也都放本地，只有 qweather 天气脚本仍走外站。
- `source/_headers` + `scripts/copy-headers.js` 给静态资源加长缓存（`pluginsSrc` 30 天 immutable、`js/css` 1 天、`libs/img` 7 天）；Cloudflare Workers 静态资源原生支持。
- 封面/图一换 WebP（1200/1600 宽，q82），首页封面合计从 ~1.2MB 降到 ~380KB。以后新图直接出 WebP 上传，文件名不要和旧图同名（图床 30 天缓存不覆盖）。
- 文章项目表 Star 排序；Hermes cron `44ab065415ed`（每周一 06:00，`~/.hermes/scripts/update_project_stars.py`，无变化静默）自动核对 122 个项目的 Star，变了就重排并 push。
- 项目/Skill 合集文章不设每类数量上限，同类交叉比较后保留；2026-12-18 扩到 122 个开源项目、53 个 Skills（11 类）。

## 新文章记录

- 2026-12-18：发布 `cloudflare-saas-custom-origin-preferred-domain`（Cloudflare 免费多回源：SaaS 自定义源站 + 优选域名）。总结 CF for SaaS 自定义源站（免费 100 个主机名、每个主机名可单独指定 custom origin）与 Workers/Pages 优选域名步骤；配图 8 张（部分取自 CMLiussss 教程，图片已转存本站图床）；含 Mermaid 链路图和 8 条踩坑清单。
