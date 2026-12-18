---
title: "【菜鸟教程】零基础 Cloudflare 优选教程"
date: 2026-12-17 22:20:00
tags: [Cloudflare, 优选, CDN, DNS, 教程]
categories: [建站]
keywords: Cloudflare 优选, 自定义主机名, 分线路解析, 阿里云 DNS, 教程
description: 零基础也能跟着做的 Cloudflare 优选教程：搞懂原理，用自定义主机名 + 分地区 DNS 把访问接到更快的节点。
cover: https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/封面-零基础Cloudflare优选-贴纸版.webp
ai: "Cloudflare 高峰期慢得没法看,用自定义主机名加分地区解析,把访问引到优选节点,这篇零基础教程手把手带你配完"
---

## 一、优选是什么，效果明显吗？

Cloudflare 的节点在晚高峰经常慢到没法用，于是就有了「节点优选」——把访问引到离你更近、线路更好的节点上。

做法是按地区分流：只把大陆用户的解析结果换成挑好的优选 IP，其它地区照旧走 Cloudflare 分配的 IP。流程是这样：

{% mermaid %}
graph TD
    A[用户访问] --> B[第三方 DNS 服务商]
    B -->|海外用户| C[返回 Cloudflare 分配的 IP]
    B -->|大陆用户| D[返回自定义的 Cloudflare 优选 IP]
    C --> E[用户访问对应节点]
    D --> E
    E --> F[实现优化]
{% endmermaid %}

效果取决于是什么请求：静态资源和前端页面走 Cloudflare Edge 缓存，换到近一点的节点会快一截；动态 API 请求仍要回源，提速有限。

## 二、如何为我的网站配置优选？

下面开始动手，每一小步都写清该点哪里。

情景带入：我是一个新手，主域名 `sin.fan` 托管在 Cloudflare 上；但 Cloudflare 太卡，我决定让用户从子域名 `abab.rikka-ai.com` 访问网站。这个子域名就是要做优选、并接入到回源域名 `abab.sin.fan` 的域名。

### 1. 检查条件

**必要条件**（缺一项都不行）：

- 一个绑了支付方式的 Cloudflare 账号（这一步要验证支付；别的路子自己搜，这里不展开）
- 至少一个可用的主域绑定在 Cloudflare 上，至少一个可添加多个解析的子域名（不同主域）。单域名接入请看另一篇优选教程
- 一个支持**分地区解析**的 DNS 服务商（例：阿里云、腾讯云、华为云……）

### 2. 基础配置

#### A. 配置回源

按上面的设定，主域是 `sin.fan`，回源域名用 `abab.sin.fan`。先给回源加一条解析：

![配置回源解析](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图一-配置回源解析.png)

*图 1：配置回源解析*

#### B. 配置自定义主机名

回源是 `abab.sin.fan`，用户要访问的是 `abab.rikka-ai.com`，按这两个值来配：

**I. 转到配置页面**

查看侧边栏，点击**自定义主机名**：

![自定义主机名入口](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图二-自定义主机名入口.png)

*图 2：自定义主机名入口*

**II. 配置默认回源**

在主页面填回源，也就是步骤 A 里加的那条解析；这里填 `abab.sin.fan`，换成你自己的即可。

![配置默认回源](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图三-配置默认回源.png)

*图 3：配置默认回源*

**III. 添加自定义主机名**

现在回源配置完毕，开始添加自定义主机名。

用户最终会用 `abab.rikka-ai.com` 访问。

首先点击「添加自定义主机名」按钮：

![添加自定义主机名按钮](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图四-添加自定义主机名按钮.png)

*图 4：添加自定义主机名按钮*

随后在新的页面中完成添加：

![填写主机名信息](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图五-填写主机名信息.png)

*图 5：填写主机名信息*

最后点击**添加自定义主机名**按钮保存设置。

到这里基础配置就完成了，接下来去接入域名并做优选。

### 3. 开始接入主机名并完成优选

回到自定义主机名页面，配好之后会看到一张卡片，后面的解析值都从这张卡片里拿。

#### A. 接入支持分地区解析的服务商

要接入的域名是 `abab.rikka-ai.com`。下面拿阿里云举例，换别的服务商思路一样：

![服务商选择](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图六-服务商选择.png)

*图 6：服务商选择*

**I. 添加域名**

把 `abab.rikka-ai.com` 添加到阿里云，会看到这样的提示：

![添加域名提示](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图七-添加域名提示.png)

*图 7：添加域名提示*

点击 `TXT授权验证` 会打开一个新的卡片：

![TXT授权验证卡片](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图八-TXT授权验证卡片.png)

*图 8：TXT授权验证卡片*

按卡片提示，要给 `alidnscheck.rikka-ai.com` 加一条 TXT 解析。回到域名原来的 DNS 服务商添加——例子里 `rikka-ai.com` 托管在 Cloudflare，所以是在 Cloudflare 后台加：

![在 Cloudflare 添加 TXT 解析](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图九-在Cloudflare添加TXT解析.png)

*图 9：在 Cloudflare 添加 TXT 解析*

回阿里云点验证，等它变通过：

![验证通过](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图十-验证通过.png)

*图 10：验证通过*

通过后进配置页，看阿里云分配的两个名称服务器：

![名称服务器信息](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图十一-名称服务器信息.png)

*图 11：名称服务器信息*

转到原服务商，为子域添加 NS 解析：

![添加 NS 解析](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图十二-添加NS解析.png)

*图 12：添加 NS 解析*

加完回阿里云刷新，看到「域名的 DNS 信息配置正确」就对了。

域名接入完成，接下来加 DNS 解析记录。

**II. 添加解析**

根据自定义主机名卡片中的要求，添加以下解析：

| 类型 | 主机记录 | 来源/线路 | 记录值 | 说明 |
| --- | --- | --- | --- | --- |
| TXT | `_acme-challenge` | — | 见卡片 | ACME 证书验证 |
| TXT | `_cf-custom-hostname` | — | 见卡片 | 自定义主机名验证 |
| CNAME | 访问域名 | 境外 | `abab.sin.fan` | Cloudflare 要求的回源解析 |
| CNAME | 访问域名 | 中国 | `saas.sin.fan` | 国内优选解析 |

**CNAME 说明：** 第一条是 Cloudflare 要求的回源解析，线路选境外；第二条给国内流量走优选，线路选中国，值填任意优选域名（这里用 `saas.sin.fan`）。

**添加示例：**

`_acme-challenge` TXT 记录：

![添加 _acme-challenge TXT 记录](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图十三-添加_acme-challenge-TXT记录.png)

*图 13：添加 _acme-challenge TXT 记录*

`_cf-custom-hostname` TXT 记录：

![添加 _cf-custom-hostname TXT 记录](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图十四-添加_cf-custom-hostname-TXT记录.png)

*图 14：添加 _cf-custom-hostname TXT 记录*

境外 CNAME 回源解析：

![境外 CNAME 解析](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图十五-境外CNAME解析.png)

*图 15：境外 CNAME 解析*

国内 CNAME 优选解析：

![国内 CNAME 解析](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图十六-国内CNAME解析.png)

*图 16：国内 CNAME 解析*

**III. 检查是否生效**

回到 Cloudflare 的自定义主机名页面刷新，两个待定都变成**有效**，说明配置都对。

到这儿就全部配完了。现在大陆用户会通过优选节点访问你的网站。

![验证生效](https://image.kytx.top/file/520blog/菜鸟教程-零基础Cloudflare优选教程/图十七-验证生效.png)

*图 17：验证生效*

