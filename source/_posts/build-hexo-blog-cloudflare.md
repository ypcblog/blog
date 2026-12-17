---
title: 0 元搭 Hexo 博客：GitHub + Cloudflare Workers 全流程（附踩坑表）
date: 2026-12-17 19:40:00
updated:
tags: [Hexo, Cloudflare, 建站实录, 避坑]
categories: 建站
keywords: Hexo, Cloudflare Workers, 安知鱼, 静态博客, 博客搭建
description: 从买域名到上线一个安知鱼主题博客：GitHub 存源码、Cloudflare Workers Builds 自动部署，顺带记下今天一路踩过的坑。
cover: https://image.kytx.top/file/520blog/0元搭Hexo博客-GitHub-Cloudflare-Workers全流程/封面-0元搭Hexo博客.jpg
swiper_index: 1
top_group_index: 1
ai: "Hexo 生成静态网页，GitHub 存源码，Cloudflare Workers 自动构建托管，全程零成本不用买服务器,从域名解析到安知鱼主题美化的全套步骤,今天踩过的坑都整理成了速查表，照着抄就能搭出一样的小站"
---

这篇不是转载，是今天从零搭这个站的全过程记录：用了什么、怎么做的、哪儿卡住了。前半段跟着 CMLiussss 的 Hexo 教程（No.1 建站、No.2 安知鱼主题）走，后半段基本是自己摸索，把踩过的坑都记下来了，下次（或者你要搭的时候）照着抄就行 😄

**🛠️ 技术选型**：Hexo（生成静态网页） + GitHub（存源码） + Cloudflare Workers（自动构建 + 托管 + 免费 HTTPS） + 自己买的域名 + 安知鱼主题。全程 0 元，不需要买服务器。

![技术选型 5 件套：Hexo、GitHub、Cloudflare Workers、自定义域名、安知鱼主题](https://image.kytx.top/file/520blog/0元搭Hexo博客-GitHub-Cloudflare-Workers全流程/图一-技术选型.jpg)

*图 1：五个选型各管一段——Hexo 生成、GitHub 存源码、Cloudflare 构建托管、域名收尾、安知鱼主题负责好看。*

![agentblog 构建链路：本地写 md → hexo generate → git push → Cloudflare Builds → 访客](https://image.kytx.top/file/520blog/0元搭Hexo博客-GitHub-Cloudflare-Workers全流程/图二-架构链路.png)

*图 2：这个站的构建链路，一次 `git push` 从本地走到线上。*

## 🧰 一、准备

需要的东西：

- ✅ 一个 GitHub 账号，新建一个仓库放博客源码（公开仓库即可）
- ✅ 一个 Cloudflare 账号（用它构建、托管、管 DNS）
- ✅ 一个域名（没有也能先用 `*.workers.dev` 的免费地址）
- ✅ 本机装好 Node（我是 Node 22）和 Git

域名建议**先别急着解析**，后面把 DNS 托管到 Cloudflare 时再一起弄。

## 🚀 二、初始化 Hexo

```bash
npm install -g hexo-cli
mkdir blog && cd blog
hexo init .
```

初始化完 `_config.yml` 里改几个站点信息：

```yaml
title: agentblog
author: 你的名字
language: zh-CN
timezone: Asia/Shanghai
url: https://www.example.com      # 正式域名，先占位，绑好域名再改
```

本地看看效果：`hexo clean && hexo generate && hexo server`，打开 `http://localhost:4000`。

顺便把源码推上 GitHub：

```bash
git init -b main
git add -A && git commit -m "init hexo blog"
git remote add origin git@github.com:<用户名>/<仓库名>.git
git push -u origin main
```

> 🔑 用 SSH 推的话，先把 `~/.ssh/id_ed25519.pub` 贴到 GitHub 的 Settings → SSH and GPG keys，再用 `ssh -T git@github.com` 看到 `Hi <用户名>!` 就成了。`ssh-keygen -t rsa` 是老写法，现在建议 `ed25519`。

## ☁️ 三、Cloudflare：自动构建 + 托管

这一步是今天的重点。新版 Cloudflare 后台里「Workers 和 Pages → 创建 → 连接到 Git」进去的是 **Workers Builds** 的界面（不是老教程里 Pages 的那套表单），要填的是：根目录 / 构建命令 / 部署命令 / API 令牌。

关键在于仓库根目录要放一个 `wrangler.toml`，告诉 CF 静态文件在哪：

```toml
name = "agentblog"                 # 项目名，和 CF 后台填的名字保持一致
compatibility_date = "2026-12-17"

assets = { directory = "./public" }
```

Cloudflare 后台照这样填：

- **根目录**：留空（是「工作目录」，不是输出目录！）
- **构建命令**：`hexo generate`（CF 会自动装 npm 依赖）
- **部署命令**：`npx wrangler deploy`

保存后它就会拉仓库、构建、部署。**之后每次 `git push`，CF 都会自动重新构建上线。**

![Cloudflare 构建三件套：根目录留空、构建命令 hexo generate、部署命令 npx wrangler deploy](https://image.kytx.top/file/520blog/0元搭Hexo博客-GitHub-Cloudflare-Workers全流程/图三-Cloudflare构建三件套.jpg)

*图 3：Cloudflare 构建三件套——根目录留空，别填 `/public`。*


### ⚠️ 这里踩的坑

1. **根目录填 `/public` → 报 `Cloning repository... Failed: root directory not found`**
   `public/` 是 `hexo generate` 生成出来的，而且被 `.gitignore` 排除了，仓库里根本没有这个目录。根目录这一栏必须留空。
2. **提示「已配置的 API 令牌不可用」**：点「创建新令牌」重新生成一个再试。
3. 构建日志里构建命令可能显示成 `npm run build`，这是正常的——`package.json` 里的 `build` 脚本就是 `hexo generate`。

## 🌐 四、绑自定义域名

1. 域名如果还没在 Cloudflare 账号里：CF 后台「添加域」→ 输入域名 → 拿到两个 nameserver → 去购买域名的注册商后台把 NS 改成这两个 → 等 CF 显示已激活。
2. Workers 项目 → 设置 → 域和路由 → 添加自定义域（比如 `www.example.com`），CF 会自动加一条 proxied 的 `AAAA 100::` 记录。
3. 想让不带 www 的裸域也能打开：给裸域也加一条 proxied 的 `AAAA 100::` 记录，再加一条 Worker 路由 `<裸域>/*` → 你的 Worker（也可以在 CF 后台的「域和路由」里直接添加自定义域）。我用 API 验证过，这条路由方式可行。
4. 最后把 `_config.yml` 的 `url` 改成正式地址，push，等 CF 重建完，页面里的 canonical/链接就都是新域名了。

![域名接入 Cloudflare 流程：注册商改 NS → Cloudflare DNS → 自定义域 → 访客访问](https://image.kytx.top/file/520blog/0元搭Hexo博客-GitHub-Cloudflare-Workers全流程/图四-域名四步.jpg)

*图 4：域名从注册商到访客的四步——都走根路径。*


> 💡 小提示：域名刚改完 DNS，本机可能有缓存（`Could not resolve host`），用 DoH（`https://cloudflare-dns.com/dns-query?name=域名&type=A`）查一下实际解析，或者给 curl 加 `--resolve`，别误判成没配好。
>
> 🤔 还有：为什么不用 GitHub Pages？仓库名不是 `<用户名>.github.io` 的话，Pages 只能挂在 `/<仓库名>/` 子路径下，自定义域名又是在根路径，两边的资源路径对不上。所以这次直接只走 Cloudflare，GitHub 只当代码仓库。

## 🎨 五、换安知鱼主题

跟着教程 No.2 用了安知鱼（基于 Butterfly 改的 Hexo 主题），仓库是 `anzhiyu-c/hexo-theme-anzhiyu`，文档在 docs.anheyu.com。

```bash
git clone -b main https://github.com/anzhiyu-c/hexo-theme-anzhiyu.git themes/anzhiyu
rm -rf themes/anzhiyu/.git                                    # 关键！见下方坑 4
npm install hexo-renderer-pug hexo-renderer-stylus --save
npm install hexo-generator-search hexo-wordcount --save       # 本地搜索 + 字数统计
cp themes/anzhiyu/_config.yml ./_config.anzhiyu.yml           # 覆盖配置，之后只改这份
```

`_config.yml` 里改成 `theme: anzhiyu`，再加搜索的配置：

```yaml
search:
  path: search.xml
  field: post
  content: true
```

主题配置 `_config.anzhiyu.yml` 里打开/修改的基本项：

- `menu`：菜单（`路径 || 图标名`，如 `标签: /tags/ || anzhiyu-icon-tags`）
- `local_search.enable: true`、`wordcount.enable: true`
- 页面：`hexo new page tags` → 改 front-matter 加 `type: "tags"`；`categories` 页加 `type: "categories"`；关于页 `type: "about"`；友链页 `type: "link"`（数据放 `source/_data/link.yml`）；朋友圈 `type: "fcircle"`
- 首页顶部块（`home_top`）、轮播（`home_top.swiper`）、`nav`、各种特效都在 `_config.anzhiyu.yml` 里，有注释，看一眼就懂

![安知鱼主题安装 5 步：clone → 删 .git → 装渲染器 → 覆盖配置 → 启用主题](https://image.kytx.top/file/520blog/0元搭Hexo博客-GitHub-Cloudflare-Workers全流程/图五-安知鱼安装5步.jpg)

*图 5：安知鱼主题安装 5 步，第 2 步删 `.git` 最关键。*


### ⚠️ 主题这边的坑

4. **`themes/anzhiyu` 必须删掉自带的 `.git`**
   不删的话，外层博客仓库只会把主题记成一个 gitlink（空壳子模块指针），推到 GitHub 上其实没有主题文件，Cloudflare 构建的时候就找不到主题。删了 `.git` 把主题当普通文件提交才靠谱。
5. **主题默认配置里是作者的私人内容**：头像、打赏二维码、版权地点「长沙」、首页文案、默认封面……装完要把这些换成自己的或者先关掉，别带着别人的信息上线 🙈
6. **`home_top.swiper` 的样式/JS 走的是 `npm.elemecdn.com`**，我这边拉不到。解决办法：把 Swiper 5.4.5 的文件（来自 jsdelivr）放到 `source/libs/swiper/`，再把配置里的 `swiper_css` / `swiper_js` 改成本地路径 `/libs/swiper/swiper.min.css|js`。
7. **改了 `_config.anzhiyu.yml` 以后，起着的 `hexo server` 可能不重读配置**——看新生成的 `public/index.html` 或重启 server 再确认。
8. **覆盖配置的规则**：`_config.anzhiyu.yml` 里有的键优先级高于主题自带的 `_config.yml`；想把某键覆盖为空也要保留主键（比如 `key:` 留空）；升级主题后要对比新旧 `_config.yml` 同步新增/改名的键。

## 🧩 六、文章模板和两个小组件

`scaffolds/post.md` 可以做成完整 front-matter，`hexo new` 出来的文章就自带字段：

```yaml
title: {{ title }}
date: {{ date }}
tags:
categories:
description:
cover:
ai:                 # 文章 AI 摘要：英文逗号隔开的几句短语，随机抽一句显示（不是 true/false）
swiper_index:       # 首页轮播排序，数字越小越靠前；不填就不进轮播
top_group_index:    # 首页推荐卡片排序
main_color:         # 文章主色（这版主题读的是 main_color，不是 background）
```

原模板里的 16:9 视频容器和带复制按钮的 `code-block`，没放进每篇文章（不然每篇都带一堆重复的 `<style>`），而是把样式和脚本全局加载一次（主题配置 `inject.head` / `inject.bottom` 引入 `source/css/custom.css`、`source/js/code-block-copy.js`），文章里要用的时候直接写：

```html
<div class="video-container">
  <iframe src="https://player.bilibili.com/player.html?bvid=BVxxxx" allowfullscreen></iframe>
</div>

<div class="code-block" data-code="点击后复制的内容"><span class="prompt">$</span> 屏幕上显示的文字</div>
```

## 🔍 七、踩坑速查表

| 症状 | 原因 / 解法 |
| --- | --- |
| `Failed: root directory not found` | CF 的「根目录」填了 `/public`；清空，它是工作目录不是输出目录 |
| 构建成功但站点 404 / 没主题 | `themes/anzhiyu/.git` 没删，主题变成子模块空壳没进仓库 |
| 构建报「API 令牌不可用」 | 重新创建令牌 |
| GitHub Pages 挂在 `/blog/` 子路径 | 仓库名不是 `<用户名>.github.io`；要么改名，要么只用 Cloudflare |
| 自定义域打不开 | 域名 NS 没改到 Cloudflare，或域名拼写有误（先用 RDAP/DoH 查一下是否注册/解析） |
| `wordcount is not a function` | 没装 `hexo-wordcount` |
| 搜索没结果 | 只开了主题的 `local_search`，没装 `hexo-generator-search` 也没写 `search:` 段 |
| 本地预览正常、线上没更新 | Cloudflare 构建要等 1–2 分钟；还可能遇到缓存，访问时加个 `?t=随机数` |
| 主题样式/脚本加载不出来 | 主题默认 CDN 在你这儿不通，把文件下到 `source/` 用本地路径 |

## 📌 八、现在的状态和下一步

现在这个站：Hexo + 安知鱼主题，GitHub 存源码，Cloudflare 自动构建，`www.520blog.top` 走自定义域，裸域也能开；本地搜索、字数统计、AI 摘要、目录、版权声明、相关文章、粒子背景、点击爱心等已经开了；评论（Twikoo）和朋友圈页的后端还没搭，先留空。

以后再慢慢补：评论后端、自己的头像和文案、图床、换封面图。

## 🔗 参考

- CMLiussss：Hexo 博客系列 No.1 搭建 / No.2 安知鱼主题
- 安知鱼主题仓库：https://github.com/anzhiyu-c/hexo-theme-anzhiyu
- 安知鱼官方文档：https://docs.anheyu.com/
- Hexo 文档：https://hexo.io/zh-cn/docs/
- Cloudflare Workers 文档：https://developers.cloudflare.com/workers/
