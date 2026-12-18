---
title: "【进阶向】Cloudflare 自定义主机名单域名优选与 Nginx SNI 分流详解"
date: 2026-12-17 22:21:00
tags: [Cloudflare, 优选, Nginx, SNI, 自定义主机名, CDN]
categories: [建站]
keywords: Cloudflare 优选, 自定义主机名, Nginx SNI, 单域名优选, CDN 分流, Nginx 反向代理
description: 用 Cloudflare 自定义主机名给单个域名做优选，再靠 Nginx 的 SNI 和 host 两层筛选藏住源站：原理、配置、坑一次讲清。
cover: https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/封面-自定义主机名SNI分流-贴纸版.webp
ai: "Cloudflare 自定义主机名配 Nginx SNI 分流,隐藏源站的同时还能走优选节点,从原理到配置一篇看懂单域名优选"
---

## 一、背景与目标

### （一）为什么搞这个

很多人在 VPS 上跑网站，前面套一层 Cloudflare，源站再用 Nginx 反代（也有用 Nginx Proxy Manager 的，配置更省事）。这篇还是拿 Nginx 讲原理，换成别的 Web 服务器也能套这个思路。

这种组合常见的用途有三个：

1. 隐藏真实 IP，减少源站被直接打的概率；
2. 给境内访问加速；
3. 其它需要让流量绕一下的场景。

核心就两步：Cloudflare 的「自定义主机名」把请求回退到源站，Nginx 的 SNI 分流按握手时的域名把流量分给正确的站点。

### （二）动手前的准备

需要三样东西：

1. 一个托管在 Cloudflare、开着**小黄云 CDN** 的域名，当**源站域名**（下例用 `test.isakura.in`）。
2. 源站服务器上已经用 Nginx 跑着一个网站，最好配好有效证书。
3. 一个对外访问的**外部域名**（下例用 Cloudflare 托管的 `abcd.isakura.in`；放在别的服务商解析也行）。

这篇只讲**单域名优选**（一个外部域名对一个源站域名）。

### （三）配完是什么效果

1. 访问 `https://abcd.isakura.in` 能看到网站内容；
2. 直接访问 `https://test.isakura.in` 返回 404；
3. 访问走优选 IP / 域名，速度变快。

### （四）这篇会讲到

1. CDN 数据怎么流；
2. Nginx 里怎么做 SNI 分流；
3. 请求链路里 host 和 SNI 分别起什么作用。

## 二、先搞懂前置知识

### （一）Nginx 配置文件（注释已写全）

1. Nginx 的配置文件主要是以**代码块**的形式存在，主要有全局代码、events 块、stream 块和 http 块。这些块里面还可以嵌套其他代码块；这里要用到的是 stream 块和 http 块：

```nginx
# 配置文件总览
# 1. 部分全局代码
# 2. events块
events {
    # 主要配置网络连接参数等等内容
}
# 3. stream块
stream {
    # 主要配置OSI七层模型中传输层的协议（L4）如tcp、udp等等
}
# 4. http块
http {
    # 主要配置OSI七层模型中应用层的协议（L7）如http
}
```

2. 部署一个普通网站只需要 **http 块**（省略无关参数）：

```nginx
http {
    server {
        listen 80;  # 监听80端口
        return 301 https://$http_host$request_uri;  # 收到80端口的http请求重定向为访问443端口的https请求
    }
    server {
        listen  443 ssl;  # 监听443端口，并启用ssl/tls加密
        server_name test.isakura.in;  # 监听域名test.isakura.in
        root   /path/to/web;  # 用于指定网站的资源文件在/path/to/web目录上
        index  index.html index.php;  # 用于指定网站的默认首页应该读取/path/to/web目录下的index.html或者index.php文件
        location / {
            try_files $uri $uri/ =404;
        }
        # location块是根据请求的URI，匹配相关路径的资源
        # （譬如访问https://test.isakura.in/abcd，就会看location /abcd {}下指定的文件资源，没有就在location / {}下来找）
    }
}
```

3. 用 **stream 模块**按 SNI 分流，再把流量转给 http 块（省略无关参数）：

```nginx
stream {
    # $ssl_preread_server_name是一个内置变量，用于记录进入nginx的流量的SNI值
    map $ssl_preread_server_name $variable {
        abcd.isakura.in abcd;
        test.isakura.in test;
    }
    # 该map块用于映射，用abcd对应代表abcd.isakura.in，用test对应代表test.isakura.in
    # 同时将这两个对应关系记录进变量$variable
    server {
        listen  443  reuseport;  # 监听443端口，并且进行端口复用
        ssl_preread on;  # 不解密流量情况下，预先读取SNI值
        proxy_pass $variable;  # 反向代理，指接收到443端口流量会根据预读取的SNI访问$variable变量指代的值（abcd/test）
    }
    upstream abcd {
        server 127.0.0.1:8080;
    }
    # 用abcd指代服务器 127.0.0.1:8080，也就是访问abcd等于访问127.0.0.1:8080，后续不配置8080端口监听服务了
    upstream test {
        server 127.0.0.1:8081;
    }
    # 用test指代服务器 127.0.0.1:8081，也就是访问test等于访问127.0.0.1:8081
}
# http模块用于在stream模块分流后，监听真实的服务
# 譬如此处监听本机的8081端口，对应test.isakura.in的网站
http {
    server {
        listen 80;
        return 301 https://$http_host$request_uri;
    }
    server {
        listen  127.0.0.1:8081 ssl;  # 监听127.0.0.1地址的8081端口，并启用ssl/tls加密
        server_name test.isakura.in;
        root   /path/to/web;
        index  index.html index.php;
        location / {
            try_files $uri $uri/ =404;
        }
    }
}
```

### （二）自定义主机名是什么

自定义主机名就是：你自己定义一个主机名 A，Cloudflare 收到访问 A 的请求时，把它回退到自定义源服务器 B。开启这个功能需要账号绑支付方式。

要注意三点：

1. B 本身要托管在 Cloudflare 并开着 CDN（A / AAAA / CNAME 记录），这样 **B 的真实 IP 不会暴露**；
2. 是 Cloudflare 的 CDN 收到访问 A 的请求后，再回源；
3. 回源时会**按你选的源服务器改写数据包的 SNI 值**。

### （三）SNI 和 host 到底有什么区别

- 请求到达服务器时，传输层是 TCP，应用层是 HTTP。
- **SNI**（Server Name Indication）是 TLS 的扩展字段，在握手阶段明文发送，让服务器在解密 HTTP 之前就知道客户端要访问哪个域名。
- **host 值**是 HTTP 协议的请求头之一，用于在应用层指定客户端想要访问的网站域名。
- 顺序是：先看 SNI 建立加密连接，再解密 HTTP 读 host 决定返回哪个站点的内容。所以 **SNI 实际上也承担了路由作用**。平时这两个值一致，**但在优选场景里 SNI 会被改掉**。

**优选场景下的数据流向：**

{% mermaid %}
graph LR
    A[用户访问 abcd.isakura.in] --> B[DNS 解析到优选 IP]
    B --> C[Cloudflare CDN 收到请求]
    C -->|host: abcd.isakura.in| D[回退到源服务器]
    C -->|SNI: test.isakura.in| D
    D --> E[Nginx stream 按 SNI 分流]
    E --> F[Nginx http 按 host 返回内容]
{% endmermaid %}

正常访问时 SNI 和 host 一致，但经过自定义主机名 + 优选配置后，**SNI 变为源服务器域名，host 保持为自定义主机名**。这就是 SNI 分流的基础。

### （四）优选 IP / 域名是什么

就是大陆访问延迟低、相对稳定的 Cloudflare CDN 节点：可以是 IP，也可以是解析到 CDN 的域名，或者是反代了 Cloudflare 的 IP（比如某些 Reality 节点）。

### （五）动手前的基础环境

**Cloudflare 配置：**

![Cloudflare 配置 1](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图一-Cloudflare配置1.png)

*图 1：Cloudflare 配置 1*

![Cloudflare 配置 2](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图二-Cloudflare配置2.png)

*图 2：Cloudflare 配置 2*

**Nginx 配置（证书已配好，省略无关项）：**

```nginx
stream {
    map $ssl_preread_server_name $map {
        test.isakura.in test;
        # 其余映射略
    }
    server {
        listen  443  reuseport;
        ssl_preread on;
        proxy_pass $map;
    }
    upstream test {
        server 127.0.0.1:8081;
    }
    upstream others {
        # 此处略去其他反代配置
    }
}
http {
    server {
        listen 80;
        return 301 https://$http_host$request_uri;
    }
    server {
        listen  127.0.0.1:8081 ssl;
        server_name test.isakura.in;
        root   /usr/local/testdir;  # 我的网页存放在/usr/local/testdir
        index  index.html;
        location / {
            try_files $uri $uri/ =404;
        }
        # ssl加密验证配置略，已经配置了证书
    }
}
```

**网站文件：**

在 `/usr/local/testdir` 放一个 `index.html`：

![网站文件目录](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图三-网站文件目录.png)

*图 3：网站文件目录*

页面很简单：打开后把当前请求的 host 显示在中间，方便确认分流有没有生效：

```html
<!DOCTYPE html>
<html lang="zh">
<head>
    <meta charset="UTF-8">
    <title>显示 Host 值</title>
    <style>
        body {
            margin: 0;
            height: 100vh;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            font-family: sans-serif;
        }
        h1 { margin-bottom: 20px; }
        #hostDisplay {
            font-size: 2em;
            color: blue;
        }
    </style>
</head>
<body>
    <h1>当前请求的 Host 是：</h1>
    <div id="hostDisplay"></div>
    <script>
        const host = window.location.host;
        document.getElementById('hostDisplay').textContent = host;
    </script>
</body>
</html>
```

**访问效果如下：**

![访问效果](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图四-访问效果.png)

*图 4：访问效果*

## 三、动手配置

### （一）加自定义主机名，指定回退源

**原理：** 这一步是告诉 Cloudflare：收到自定义主机名的请求时，回源到哪台服务器拿内容。

**1. 添加默认回退源**

把 `test.isakura.in` 填成回退源。只要前面条件都满足，加完等几秒刷新就会显示有效。

![添加回退源服务器](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图五-添加回退源服务器.png)

*图 5：添加回退源服务器*

**2. 添加自定义主机名**

主机名填 `abcd.isakura.in`，自定义源服务器要选「自定义源服务器」，并填回退源 `test.isakura.in`。

![添加自定义主机名 1](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图六-添加自定义主机名1.png)

*图 6：添加自定义主机名 1*

![添加自定义主机名 2](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图七-添加自定义主机名2.png)

*图 7：添加自定义主机名 2*

![添加自定义主机名 3](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图八-添加自定义主机名3.png)

*图 8：添加自定义主机名 3*

![添加自定义主机名 4](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图九-添加自定义主机名4.png)

*图 9：添加自定义主机名 4*

**关于自定义源服务器：**

- **默认源服务器：** 回退到默认源，SNI 会设成「自定义主机名的 host 值」
- **自定义源服务器：** 回退到自定义源，SNI 会设成「自定义源服务器域名」

**注意：** 如果自定义主机名也托管在同一个 Cloudflare 账号下，选「默认源服务器」可能在回源时又被 CF 当成自己的域名绕回去，报 **Error 1000**。这种情况请选「自定义源服务器」。

**关于主机名状态：**

域名本身就在 Cloudflare 解析时，状态会自动变「有效」；否则要去解析商加 TXT 验证。

**证书验证方式：**

- **HTTP 验证：** 自动验证，要求不是泛域名，且这个主机名归 Cloudflare 或已由 Cloudflare 代理流量。
- **TXT 验证：** HTTP 验证走不通时用这个，在解析商加 TXT 记录。

**3. 用 TXT 方式验证证书（能 HTTP 验证就优先用 HTTP，这里演示 TXT）**

![TXT 验证](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图十-TXT验证.png)

*图 10：TXT 验证*

![TXT 验证记录](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图十一-TXT验证记录.png)

*图 11：TXT 验证记录*

过一会刷新状态，证书变为有效：

![证书有效](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图十二-证书有效.png)

*图 12：证书有效*

### （二）给自定义主机名加 DNS 解析（优选的关键一步）

**原理：** Cloudflare 知道收到请求后该回源到哪了，但这个请求会先到哪个 CDN 节点，取决于你把主机名解析到了哪里。这一步就是把自定义主机名解析到 Cloudflare 的 CDN 上，**落到哪个节点由你定**。

**附：** 解析可以放在别的服务商做；国内服务商还能顺便做国内外线路分流。

**1. 找一个优选 IP / 域名**

这个自己找，网上一搜很多。这里直接用一个带三线解析的域名：`*.cloudflare.182682.33.xyz`。

**2. 给自定义主机名加解析，指向优选 IP / 域名**

![添加解析](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图九-添加自定义主机名4.png)

*图 9：添加解析（同图 9）*

**小技巧：** 可以加一条 CNAME 记录 `cdn.isakura.in` 指向优选域名。以后要给别的域名做优选，直接 CNAME 到 cdn.isakura.in；想换优选域名也只改这一条。

![CNAME 配置](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图十三-CNAME配置.png)

*图 13：CNAME 配置*

到这一步，优选已经能用了，但此时访问 `abcd.isakura.in` 和 `test.isakura.in` 都能打开。为了源站安全，还得再做两步。

### （三）Nginx 配 SNI 分流，挡掉大部分无效请求

**原理：** 正常请求的 SNI 和 host 是一致的；配完自定义主机名 + 优选后，请求到达服务器时 **host 还是自定义主机名，SNI 变成了源站域名**。

上面已经设置自定义主机名是 abcd.isakura.in、源服务器是 test.isakura.in，所以访问 `https://abcd.isakura.in` 时，请求来到服务器，host 值为 abcd.isakura.in，SNI 值为 test.isakura.in。

所以分流靠 stream 块，前面的配置已经覆盖了，不用改。

关键是 stream 里的 **map 块**：把允许的 SNI 列进去，不在表里的 SNI 会被拒绝。

```nginx
stream {
    map $ssl_preread_server_name $map {
        test.isakura.in test;
        # 其余映射略，在此对需要预读的SNI进行限定
    }
    server {
        listen  443  reuseport;
        ssl_preread on;
        proxy_pass $map;
    }
    # 该stream的server块就会默认根据$map变量分流，只需要在上面的map块进行sni配置即可
    upstream test {
        server 127.0.0.1:8081;
    }
    upstream ...... {
        # 此处略去其他反代配置......
    }
}
```

### （四）只放行自定义主机名的请求

**原理：** 上一步只按 SNI 筛过一遍；这里再在 http 块里按 host 判断，host 不是自定义主机名就直接 404。

根据 host 值判断是应用层的事，在 Nginx 的 http 块里，给 location 加一段 if 判断：当 host 不等于 `abcd.isakura.in` 时返回 404。

```nginx
http {
    server {
        listen 80;
        return 301 https://$http_host$request_uri;
    }
    server {
        listen  127.0.0.1:8081 ssl;
        server_name test.isakura.in;
        root   /usr/local/testdir;  # 我的网页存放在/usr/local/testdir
        index  index.html;
        location / {
            try_files $uri $uri/ =404;
            if ($host != "abcd.isakura.in") {
                return 404;
            }
            # 这里是配置的关键，host值不等于abcd.isakura.in时，返回404
        }
        # ssl加密验证配置略，已经配置了证书
    }
}
```

这样只有 host 为 `abcd.isakura.in` 的请求能拿到内容，直接用 `test.isakura.in` 访问会 404。

![test.isakura.in 返回 404](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图十三-CNAME配置.png)

*图 13：test.isakura.in 返回 404（同图 13）*

### （五）检查 Cloudflare 加密模式

这里说的是 Cloudflare 回源到源站时加不加密（开小黄云时就能设），四种模式：

![加密模式选项](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图十四-加密模式选项.png)

*图 14：加密模式选项*

| 模式 | 用户 ↔ Cloudflare | Cloudflare ↔ 源站 | 说明 |
| --- | --- | --- | --- |
| **完全严格（Full Strict）** | Cloudflare 证书加密 | SSL 加密 + 证书验证 | **建议用这个**，网站有证书就选它 |
| **完全（Full）** | Cloudflare 证书加密 | SSL 加密，证书不验证 | 证书过期/不匹配也能通过 |
| **灵活（Flexible）** | Cloudflare 证书加密 | HTTP 明文，无加密 | 不建议，不安全 |
| **关闭** | 无加密 | 无加密 | 全链路无加密 |

按源站部署情况选，**建议至少 Full**；源站证书正常就直接 Full (strict)。

最后用 ITDOG 看优选前后的对比：

**未优选：**

![优选前测速](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图十五-优选前测速.png)

*图 15：优选前测速*

**优选后：**

![优选后测速](https://image.kytx.top/file/520blog/Cloudflare自定义主机名单域名优选与Nginx-SNI分流/图十六-优选后测速.png)

*图 16：优选后测速*

## 四、小结

上面的原理是我自己翻资料、问 AI 整理出来的，理解可能有偏差，发现错误欢迎指正。

这篇是用 Cloudflare 单域名优选讲清 CDN 和 Web 服务器怎么配合，思路放到其它场景也能用。

