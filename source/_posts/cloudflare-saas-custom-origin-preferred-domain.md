---
title: Cloudflare 免费多回源：SaaS 自定义源站 + 优选域名
date: 2026-12-18 13:20:00
tags: [Cloudflare, SaaS, 自定义源站, Workers, Pages, 优选域名]
categories: [建站]
keywords: Cloudflare for SaaS, 自定义源站, 多回源, 自定义主机名, Workers 优选域名, Pages 优选域名
description: "Cloudflare for SaaS 免费版现在能给每个自定义主机名单独指定源站；再配合 Workers 和 Pages 的优选域名，多源站和国内线路可以分开处理。这篇把两套做法的步骤、验证和容易踩的坑讲清楚。"
cover: https://image.kytx.top/file/520blog/Cloudflare免费多回源-SaaS自定义源站与优选域名/封面-Cloudflare多回源-贴纸版.webp
ai: "Cloudflare for SaaS 把自定义源站下放到免费版,每个自定义主机名都能单独回源;Workers 和 Pages 也能用优选域名分线路,这篇把两套配置、验证方法和踩坑点一次讲清"
---

Cloudflare for SaaS 前阵子放开了自定义源站（Custom origin server）：以前是企业版功能，现在免费版也能用，而且一个自定义主机名可以指定一个独立源站。另一边，Workers 和 Pages 用优选域名把大陆流量引到线路更好的 Cloudflare 边缘，也一直有人在做。

这篇把两件事放到一起：先把概念分清楚，再把 SaaS 多回源和 Workers / Pages 优选域名的步骤各走一遍，最后集中记一下容易踩的坑。

先说结论：**SaaS 自定义源站是官方功能，适合多源站、业务域名放第三方 DNS 的场景；优选域名不是官方功能，只是社区玩法，有账号和线路失效的风险。** 想试优选，先用测试子域，别直接动主站。

## 一、先把几个概念分清

很多人把“回源”“自定义源站”“自定义主机名”混着叫，配的时候就会找不到入口。

| 名称 | 是什么 | 在哪里配 |
| --- | --- | --- |
| 自定义主机名 | 客户的业务域名，接入到你的 SaaS 区，由 Cloudflare 管证书和代理 | SSL/TLS → 自定义主机名 |
| 回退源 | 默认回源主机名，必须是你 SaaS 区里一条开了橙云的记录 | 自定义主机名页面的 fallback origin |
| 自定义源站 | 给某个自定义主机名单独指定回源主机名，不填就走回退源 | 添加自定义主机名时填写 |

几个硬限制，配之前先知道：

- 免费套餐含 **100 个自定义主机名**，超过后每个 $0.10/月，上限 50,000 个。它是 100 个主机名，不是 100 个回源 IP。
- 自定义源站必须是一个**已存在的回源主机名**，在同一个 Cloudflare 账号里有一条开了橙云的 A、AAAA 或 CNAME 记录；不能填 IP，也不支持泛解析。
- 自定义主机名不能和 SaaS 区的 zone 名相同；业务域名最好放在 DNSPod、华为云这类第三方 DNS，回源区单独用一个 Cloudflare zone，避免 NS 和回源记录绕在一起。
- 有帖子反馈开通 Cloudflare for SaaS 需要绑卡或者 PayPal 验卡，不一定会扣款；具体以账号页面为准。

链路大概是这样：

{% mermaid %}
graph LR
    A[访客] --> B[业务域名 DNS]
    B -->|CNAME 到回源主机名| C[Cloudflare 边缘]
    C -->|命中自定义主机名| D{选哪个源站}
    D -->|custom origin = back1| E[源站 1]
    D -->|custom origin = back2| F[源站 2]
    D -->|没指定| G[默认回退源]
{% endmermaid %}

## 二、SaaS 自定义源站：一步步配置

### 1. 准备回源区和回源主机名

先准备一个托管在 Cloudflare 的域名做 SaaS 区，下面拿 `saas.example.com` 举例。在它的 DNS 里建几条记录：

- `fallback.saas.example.com` → 默认源站 IP，A 记录，**开橙云**
- `back1.saas.example.com` → 源站 1 的 IP，A 记录，**开橙云**
- `back2.saas.example.com` → 源站 2 的 IP，A 记录，**开橙云**

不要用 CNAME 指到另一个也开了橙云的 Cloudflare 域名，那样会绕回 Cloudflare 自己。最省事的做法就是 A/AAAA 直接指源站，橙云开着；公网解析出来是 Cloudflare 的 IP，回源地址只有 Cloudflare 知道。

源站防火墙记得只放 Cloudflare 的回源 IP 段；有条件的把 Authenticated Origin Pulls 也开上。

### 2. 启用 SaaS，设置回退源

在 Cloudflare 控制台进入 **SSL/TLS → 自定义主机名（Custom Hostnames）**，开通 Cloudflare for SaaS。然后在 Fallback Origin 填上一步的 `fallback.saas.example.com`，保存后等状态变成 Active。

这里的 Active 只说明 Cloudflare 已经拿到这条回源记录，不代表源站已经能正常访问。配完自己先访问一下源站，确认证书和页面都正常。

### 3. 添加自定义主机名

点“添加自定义主机名”，填客户访问的域名，例如 `www.example.net`；在自定义源站里填 `back1.saas.example.com`。不填就统一走 fallback 源站。

证书验证选 TXT，或者按页面给的 DCV 委派 CNAME 做。两种只选一种，值照抄页面，不要自己猜：

- TXT：在业务域名 DNS 里加 `_acme-challenge.www.example.net` 的 TXT 记录。
- DCV 委派：把 `_acme-challenge.www.example.net` CNAME 指到页面给的目标，以后续期不用再手动改。

建议用 DCV 委派，一次配置长期自动续。自定义主机名的状态和证书状态要都变成 Active / Active 才算好。

### 4. 业务域名解析到回源主机名

在业务域名所在的 DNS（DNSPod、华为云等）加一条 CNAME：

```text
www.example.net  CNAME  back1.saas.example.com
```

这时 `www.example.net` 解析出来是 Cloudflare 的 Anycast IP，不是源站 IP；Cloudflare 通过 SNI 和 Host 认出这是 `www.example.net` 这个自定义主机名，再按 custom origin 回源到 `back1`。这是正常的，不要因为解析结果不是源站 IP 就以为配错了。

多个业务域名分别填 `back1`、`back2` 就能落到不同源站。验证时最好在源站日志里看请求，或者查 Cloudflare 的请求分析；别加随机参数硬刷，静态站有缓存时看不出回源。

### 5. 验证

- `dig +short A www.example.net` 应该返回 Cloudflare 的 IP，而不是源站 IP。
- `curl -I https://www.example.net` 看状态码和证书，证书的 SAN 应该包含业务域名。
- 自定义主机名页面看状态；还在 Pending 就看 validation 报错，常见的是业务域名还没 CNAME 到 SaaS 区，或者 DCV 记录没生效。
- 源站日志确认回源，再测 404、图片和接口，确认不是只有首页能打开。

## 三、Workers 和 Pages 的优选域名

这部分来自社区教程。原理是：把你域名的 CNAME 指到一个已经托管在 Cloudflare 的“优选域名”，让访客解析到线路不同的 Cloudflare 边缘 IP；请求里的 SNI 和 Host 还是你的域名，所以证书和页面不受影响。

教程里的 `visa.cn` 只是示例，不是官方服务。优选域名可以挑社区维护的，也可以自己找，但对方改不了解析或者哪天不解析了，你的域名就会跟着挂；用之前先看它是不是还在 Cloudflare 上。

### 1. Workers：CNAME 改 DNS-only + 加 Worker 路由

重点顺序：先解除 Worker 上原来的自定义域名绑定，再改 DNS，再加路由。原来的绑定会占着记录，直接改 CNAME 会冲突。

1. 在 SaaS 区或者你的域名 DNS 里，给 `img.example.com` 建一条 CNAME，目标填优选域名，**代理状态选“仅 DNS”**，不要开橙云。

![Workers 优选：CNAME 目标填优选域名，代理状态选仅 DNS](https://image.kytx.top/file/520blog/Cloudflare免费多回源-SaaS自定义源站与优选域名/图一-自定义域CNAME到优选域名.webp)

*图 1：CNAME 填优选域名，代理状态必须是“仅 DNS”。截图里是帖子示例域名，操作时换成你自己的。*

2. 进入该域名的 Workers 路由页面，点“添加路由”。

![Workers 路由入口](https://image.kytx.top/file/520blog/Cloudflare免费多回源-SaaS自定义源站与优选域名/图二-Workers路由入口.webp)

*图 2：在左侧菜单进入 Workers 路由。*

3. 路由填 `img.example.com/*`，Worker 选你的项目，保存。

![添加 Worker 路由](https://image.kytx.top/file/520blog/Cloudflare免费多回源-SaaS自定义源站与优选域名/图三-添加Worker路由.webp)

*图 3：路由末尾的 `/*` 不能省，否则只匹配首页。*

4. 去 SSL/TLS → 边缘证书，确认 `img.example.com` 的通用 SSL 证书已经签发。然后拿 ITDOG 或几个运营商测一下；帖子里的前后对比只能当参考，实际看时间和地区。

![Workers 优选前后对比](https://image.kytx.top/file/520blog/Cloudflare免费多回源-SaaS自定义源站与优选域名/图四-优选前后对比.webp)

*图 4：帖子里优选前后的国内测速对比，不代表你的域名一定有同样提升。*

### 2. Pages：自定义域 + 华为云 DNS 分线路

Pages 的思路是让子域自己托管 DNS，再用地域线路把大陆访客指向优选域名，其他人照旧走 Pages 分配的域名。

1. 先在 Pages 项目里添加自定义域，等页面给出 `<project>.pages.dev` 的 CNAME 目标并验证通过。

![Pages 自定义域验证](https://image.kytx.top/file/520blog/Cloudflare免费多回源-SaaS自定义源站与优选域名/图五-Pages自定义域验证.webp)

*图 5：先加 Pages 自定义域，记下分配的 pages.dev 目标。*

2. 在华为云国际版 DNS 里为这个**子域**创建公网域名（不是整个主域名）。注册国际版时如果总跳国内版，用全局代理；帖子里当时不需要实名。先在子域下加两条 CNAME，主机记录都留空（代表当前子域）：

- 全网默认：记录值填 Pages 给的 `<project>.pages.dev`。
- 地域解析 → 中国大陆：记录值填优选域名。
- TTL 可以先用 300 秒，方便验证和回滚。

![华为云全网默认 CNAME](https://image.kytx.top/file/520blog/Cloudflare免费多回源-SaaS自定义源站与优选域名/图六-华为云全网默认CNAME.webp)

*图 6：全网默认记录，值填 Pages 分配的域名。*

![华为云大陆线路 CNAME](https://image.kytx.top/file/520blog/Cloudflare免费多回源-SaaS自定义源站与优选域名/图七-华为云大陆线路CNAME.webp)

*图 7：中国大陆线路单独指到优选域名。*

3. 记录加完后，到父域名的 DNS 里给 `img` 加 NS 记录，把子域交给华为云解析。把华为云给的 4 条 NS 记下来：

```text
img  NS  ns1.huaweicloud-dns.com.
img  NS  ns1.huaweicloud-dns.cn.
img  NS  ns1.huaweicloud-dns.net.
img  NS  ns1.huaweicloud-dns.org.
```

![子域 NS 委派记录](https://image.kytx.top/file/520blog/Cloudflare免费多回源-SaaS自定义源站与优选域名/图八-子域NS委派记录.webp)

*图 8：父域名里给子域加 4 条 NS 记录，把解析权交给华为云。*

4. 等 NS 和 CNAME 生效，分别从国内和海外测；Pages 那边的自定义域状态也要确认。不要在生效前就把主站切过去。

## 四、最容易踩的坑

1. **Workers 和自定义源站会打架。** 官方文档写明：Worker 路由匹配到请求后，请求直接由 Worker 处理，SaaS 的 custom origin server 会被绕过。用 Workers 做回退源时，回源域建 `AAAA 100::`，Worker 路由写 `*/*`；这时给自定义主机名指定的自定义源站不会生效。真想一个站群多个小鸡，就别让 Worker 路由接那些主机名，或者用 Worker 自己按 Host 分流。
2. **回源记录别套娃。** 回源主机名要开着橙云，但别 CNAME 到另一个开着橙云的 Cloudflare 域名，否则会回源到 Cloudflare 自己；直接 A/AAAA 指源站最稳。
3. **CNAME 目标不是源站 IP 是对的。** 业务域名 CNAME 到回源主机名后，DNS 返回 Cloudflare IP 才正常；返回源站 IP 反而说明回源记录没开橙云，或者你绕开了 SaaS。
4. **验证要过两关。** 业务域名要 CNAME 到 SaaS 区，证书还要过 DCV（TXT 或 DCV 委派）。页面显示 pending 时先看具体报错，别反复删了重加；DNS 传播和证书签发都要几分钟。
5. **Worker 路由末尾要有 `/*`，原自定义域要先解绑。** 两个都做到，再检查一遍 DNS 是不是“仅 DNS”；用全橙云的记录套 Worker 路由，常见结果是 1014 或一直打不开。
6. **Pages 的 NS 委派只给要优选的子域。** 不要把主域名的 NS 一起搬走；父域里 `img NS ...` 和华为云里的 `@ CNAME ...` 是两层，别填混。
7. **源站 SSL 的 SNI 和 Host 不一样。** 用 custom origin 回源时，SNI 是回源主机名（比如 `back1.saas.example.com`），Host 是客户访问域名（比如 `www.example.net`）。开 Full (strict) 时源站证书要覆盖回源主机名，Nginx 也要接得住客户 Host，否则容易 525、526 或者落到默认站点。
8. **优选域名有风险。** 它依赖第三方域名和 Cloudflare 的路由，不是官方保证的能力；被风控、对方换 NS、线路变化都可能失效。主站别直接上，先用测试子域；图床这种另一个账号的域名也要单独看，别顺手一起改。

## 五、这套东西适合谁

如果你是多个小鸡、多条线路，需要按域名回源，又不想暴露源站 IP，那么 SaaS 自定义源站是现在免费方案里最值得用的：业务域名放在自己熟悉的 DNS，Cloudflare 负责证书和边缘，源站只放行 Cloudflare。

如果只是像这个博客一样，GitHub 存源码、Workers 出静态页面，那么它没有传统源站，custom origin 并不会让国内到 Cloudflare 的那一跳更快；此时 SaaS 的作用主要是把业务域名从 Cloudflare DNS 解耦，方便以后接第三方解析或国内入口。优选域名可以直接改那一跳，但有上面说的风险，建议只拿测试子域验证，别把主站当试验田。

## 参考

- [Cloudflare Changelog：Increased limits for Cloudflare for SaaS and Secrets Store](https://developers.cloudflare.com/changelog/2025-05-19-paygo-updates/)
- [Cloudflare Docs：Custom origin server](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/start/advanced-settings/custom-origin/)
- [Cloudflare Docs：Workers as your fallback origin](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/start/advanced-settings/worker-as-origin/)
- [Cloudflare for SaaS Plans](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/plans/)
- 社区帖子：[356972](https://www.nodeseek.com/post-356972-1)、[357211](https://www.nodeseek.com/post-357211-1)、[357317](https://www.nodeseek.com/post-357317-1)、[357645](https://www.nodeseek.com/post-357645-1)
- 社区教程：[加速你的项目！详解 Cloudflare Workers & Pages 优选域名设置](https://blog.cmliussss.com/p/BestWorkers/)
