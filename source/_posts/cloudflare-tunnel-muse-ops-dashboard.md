---
title: Cloudflare Tunnel 实战：没有公网 IP，也能做内网穿透和运维大屏
date: 2026-12-18 10:40:00
tags: [Cloudflare Tunnel, 内网穿透, 运维, 自建服务]
categories: [建站]
keywords: Cloudflare Tunnel, cloudflared, 内网穿透, 无公网 IP, 运维大屏, macOS 液态玻璃
description: 用 Cloudflare Tunnel 把没有公网 IP 的机器暴露到公网，顺手搭一个带密码保护的运维大屏；附 DNS SRV 失败与 UDP 被封两个坑的解法。
cover: https://image.kytx.top/file/520blog/Cloudflare-Tunnel实战-无公网IP内网穿透与运维大屏/封面-CloudflareTunnel实战-贴纸版.webp
swiper_index: 4
top_group_index: 4
ai: "没有公网 IP 的机器也能被公网访问：用 Cloudflare Tunnel 建一条出站隧道,从建隧道、装 cloudflared 到自建带密码的液态玻璃运维大屏,顺手记下 DNS SRV 走不通和 UDP 被封这两个坑"
---

一台没有公网 IP 的机器，想从外面打开它上面的面板、SSH 或本地服务，按老办法得先找一台公网中转。Cloudflare Tunnel 能省掉这一步：内网机器上的 cloudflared 主动往外连 Cloudflare，外面的请求再从 Cloudflare 转回来，机器不用开任何入站端口。

这篇拿一台 MUSE 上的机器为例，把部署过程走一遍，顺手在 8080 端口搭了个带密码保护的运维大屏。中间遇到的两个坑——DNS SRV 解析失败、UDP 被封——也一起记下来。

![Tunnel 链路：公网用户访问域名 → Cloudflare 边缘 → cloudflared 主动出站连接 → 内网机器 localhost:8080](https://image.kytx.top/file/520blog/Cloudflare-Tunnel实战-无公网IP内网穿透与运维大屏/图一-Tunnel链路-说明图版.webp)

*图 1：不需要入站端口——内网机器主动连 Cloudflare，公网请求再被转发回来。*

## 一、为什么用 Cloudflare Tunnel

frp、ngrok 这些传统内网穿透，要么得有一台公网 IP 的中转服务器，要么有流量、带宽和端口限制。Cloudflare Tunnel 的好处很直接：

- 免费，个人用流量基本不用操心
- 不用公网 IP，内网机器只要能出站访问 Cloudflare
- HTTPS 证书由 Cloudflare 自动签发
- HTTP、SSH、RDP 这类 TCP 服务都能转

原理一句话：内网机器跑一个 cloudflared 客户端，它主动向 Cloudflare 边缘建立长连接；公网请求先到 Cloudflare，再顺着这条连接转回内网。全程不需要入站端口。

## 二、在 Cloudflare 后台建隧道

1. 登录 Cloudflare Dashboard → 左侧 Zero Trust → Networks → Tunnels
2. 点 Create a tunnel，类型选 Cloudflared，起个名字，比如 my-tunnel
3. 复制生成的 Tunnel Token（一长串 JWT），后面客户端要用
4. 在 Public Hostname 里加一条路由，比如：
   - Hostname：panel.example.com
   - Service：http://localhost:8080

意思是：访问 `https://panel.example.com` 的请求，会被转到运行 cloudflared 那台机器的本地 8080 端口。

> ⚠️ Tunnel Token 相当于这台机器的接入凭证，别发到公开场合，也别提交到 Git 仓库。

## 三、装 cloudflared 并启动

### 1. 安装

Debian / Ubuntu 用官方仓库：

```bash
# 添加 Cloudflare GPG key
sudo mkdir -p --mode=0755 /usr/share/keyrings
curl -fsSL https://pkg.cloudflare.com/cloudflare-public-v2.gpg \
  | sudo tee /usr/share/keyrings/cloudflare-public-v2.gpg >/dev/null

# 添加 apt 源
echo 'deb [signed-by=/usr/share/keyrings/cloudflare-public-v2.gpg] \
  https://pkg.cloudflare.com/cloudflared any main' \
  | sudo tee /etc/apt/sources.list.d/cloudflared.list

# 安装
sudo apt-get update && sudo apt-get install cloudflared
```

不想加源，也可以直接下二进制，解压即用：

```bash
curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -o cloudflared
chmod +x cloudflared
```

### 2. 先跑基础版

```bash
cloudflared tunnel --no-autoupdate run --token <你的Tunnel Token>
```

正常情况下几秒钟就能看到 `Registered tunnel connection`，说明隧道通了，这时访问在 Dashboard 配好的域名，应该能打开内网服务。

但如果你在受限网络里（沙箱、某些云主机、公司内网），大概率会碰到下面两个坑。

## 四、坑一：DNS 解析失败

### 症状

日志里反复出现：

```
ERR Failed to fetch features ... lookup cfd-features.argotunnel.com on [xxx]:53: server misbehaving
ERR ... Could not lookup srv records on _v2-origintunneld._tcp.argotunnel.com
```

### 原因

cloudflared 启动时要通过 DNS SRV 记录发现 Cloudflare 边缘节点（`region1.v2.argotunnel.com` 这类）。有些 DNS 服务器不支持或会错误处理 SRV 查询，节点发现就失败了。

### 解法：DoH 查 IP，再用 --edge 绕过

先用 DNS-over-HTTPS 走 1.1.1.1 查边缘节点 IP：

```bash
curl -s "https://1.1.1.1/dns-query?name=region1.v2.argotunnel.com&type=A" \
  -H "accept: application/dns-json"
```

返回类似：

```json
{"Answer": [{"data": "198.41.192.27"}, {"data": "198.41.192.227"}, ...]}
```

然后用 `--edge` 直接指定，跳过 DNS 发现：

```bash
cloudflared tunnel --no-autoupdate \
  --edge 198.41.192.27:7844 \
  run --token <你的Tunnel Token>
```

> 💡 这个办法也适用于别的 DNS 被污染或劫持的环境。边缘 IP 段相对固定（`198.41.192.0/20` 等），换一个通常也能用。

## 五、坑二：UDP 被封

### 症状

指定 `--edge` 后变成：

```
ERR Failed to dial a quic connection ... write udp [::]:xxxxx->198.41.192.27:7844: sendmsg: operation not permitted
```

### 原因

cloudflared 默认用 QUIC（基于 UDP）连边缘节点；不少受限环境直接禁了 UDP 出站，QUIC 握手就没法完成。

### 解法：用 --protocol http2 走 TCP

```bash
cloudflared tunnel --no-autoupdate \
  --edge 198.41.192.27:7844 \
  --protocol http2 \
  run --token <你的Tunnel Token>
```

看到 `Registered tunnel connection ... protocol=http2` 就对了。HTTP/2 走 TCP 443，延迟比 QUIC 略高一点，但稳。

要挂后台就跑：

```bash
nohup cloudflared tunnel --no-autoupdate \
  --edge 198.41.192.27:7844 \
  --protocol http2 \
  run --token <你的Tunnel Token> > /tmp/cloudflared.log 2>&1 &
```

## 六、自建运维大屏

隧道通了，就在同一台机器的 8080 端口搭一个运维大屏。后端用 Python 标准库写，不引第三方依赖：

```python
from http.server import HTTPServer, BaseHTTPRequestHandler
import json, subprocess

def sys_stats():
    cpu = subprocess.getoutput("top -bn1 | grep '%Cpu' | awk '{print $2+$4}'")
    mem = subprocess.getoutput("free | awk '/Mem/{printf \"%.1f\", $3/$2*100}'")
    disk = subprocess.getoutput("df / | tail -1 | awk '{print $5}' | tr -d '%'")
    return {"cpu": cpu, "mem": mem, "disk": disk}

class H(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/api/stats":
            d = json.dumps(sys_stats()).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers(); self.wfile.write(d)
        # ... 其他路由
```

前端用原生 HTML/CSS/JS，定时 `fetch('/api/stats')` 刷新。功能大概这几块：

- **实时监控**：CPU、内存、磁盘使用率（带颜色预警）、系统负载
- **服务状态**：关键进程是否存活
- **多机管理**：通过 SSH 把另一台 VPS 的状态也接进来一起看

![运维大屏示意：毛玻璃卡片、CPU/内存/磁盘环形图、服务状态、多机管理、密码保护](https://image.kytx.top/file/520blog/Cloudflare-Tunnel实战-无公网IP内网穿透与运维大屏/图二-运维大屏-说明图版-v2.webp)

*图 2：大屏效果示意（非实际截图）——毛玻璃卡片、资源环形图、服务状态和多机列表。*

## 七、给大屏加密码

公网能打开的页面，至少加一道门。做法很土但够用：

1. 后端 `/api/login` 校验密码，成功返回一个随机 token
2. 前端登录后把 token 存进 sessionStorage，之后每次请求带上 X-Token
3. 后端对所有 `/api/*` 请求校验 token

```python
import secrets
_tokens = set()

# 登录成功后
if data.get("password") == "你的密码":
    tk = secrets.token_hex(16)
    _tokens.add(tk)
    return {"ok": True, "token": tk}
```

> 这是轻量自用的折中。正式点建议直接用 Cloudflare Access（Zero Trust 自带，不用自己写登录）。

## 八、macOS 液态玻璃风格

最后一步是颜值。参考 macOS 的 Liquid Glass 风格，核心 CSS 就这么几行：

```css
.glass {
  background: rgba(255, 255, 255, 0.55);
  backdrop-filter: blur(30px) saturate(180%);
  -webkit-backdrop-filter: blur(30px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.45);
  border-radius: 28px;
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.12);
}
```

登录页可以配一张随机背景图（比如 random.mozuiapp.com 这类随机图 API），每次打开都是不同风景，毛玻璃卡片浮在上面，效果很直观。

几个要点：

- **大圆角**：卡片 20–28px，按钮和输入框 14–16px
- **高饱和模糊**：saturate(180%) 让背景色彩更通透
- **细腻阴影**：多层柔光阴影，做出悬浮感
- **苹果式排版**：-apple-system 字体，标题 letter-spacing 收一点

## 九、收尾

| 步骤 | 要点 |
| --- | --- |
| 创建隧道 | Dashboard → Zero Trust → Tunnels，配好域名路由 |
| 安装客户端 | 官方 apt 源，或直接下二进制 |
| DNS 坑 | DoH 查边缘 IP + --edge 绕过 |
| UDP 坑 | --protocol http2 走 TCP |
| 运维大屏 | Python 标准库后端 + 原生前端，零依赖 |
| 安全 | 登录页 + API token 校验 |
| 美化 | 毛玻璃 + 随机背景图 + 大圆角 |

两个参数记住就行：`--edge` 解决 DNS 找路，`--protocol http2` 解决 UDP 不通；正常网络不用加。一台没有公网 IP 的机器，也能有公网可访问、带密码还好看的运维面板。

参考：Cloudflare Tunnel 官方文档 https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/
