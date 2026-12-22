---
title: "VPS 常用脚本及网址"
date: 2026-12-17 22:22:00
tags: [脚本, 工具, IP检测, BBR]
categories: [开源精选]
keywords: VPS 常用命令, 3X-ui, sing-box, warp, 流媒体检测, 融合怪, IP 纯净度, ufw, BBR
description: VPS 开箱速查：初始化装包、BBR、3X-ui / sing-box 一键脚本，流媒体与延迟检测，warp 和 IP 纯净度检测站；附五模块速查表和容易错的地方。
cover: https://image.kytx.top/file/520blog/VPS常用脚本及网址/封面-VPS常用脚本-贴纸版.webp
ai: "VPS 到手先装基础包和 BBR,再按需上 3X-ui 或 sing-box,最后做流媒体、延迟和 IP 纯净度检测,五块命令一张速查表"
---


这一篇是 VPS 开箱速查清单：从初始化、装面板、跑检测脚本到查 IP 纯净度，常用命令全收在这里，开新机器照着敲就行。刚拿到机器、准备搭节点，或者想确认线路和解锁情况，都可以按下面的顺序来。

![VPS 五个模块速查](https://image.kytx.top/file/520blog/VPS常用脚本及网址/图一-VPS五个模块-说明图版-v2.webp)

*图 1：五个模块，一张图收好——基础环境、节点搭建、检测脚本、WARP、IP 查询。*

## 先看全貌：五块各管什么

| 模块 | 常用工具 / 脚本 | 解决什么问题 | 什么时候跑 |
| --- | --- | --- | --- |
| 基础环境 | ufw、sudo、curl、unzip、BBR | 装好底包、防火墙和 TCP 加速 | 拿到新机器第一步 |
| 节点搭建 | 3X-ui、sing-box | 起面板或一键节点 | 基础环境之后 |
| 检测脚本 | 流媒体解锁、融合怪、延迟、NodeQuality | 看解锁、线路质量和延迟 | 装好节点或换线路后 |
| WARP | fscarmen/warp | 给只有 IPv6 的机器补 IPv4 出口 | 机器缺 IPv4 时 |
| IP 查询 | 当前IP、ping0.cc、itdog、ip2location | 查 IP 类型、纯净度和延迟 | 买机器或换 IP 后 |

## 1. 基础环境

开新机器的第一步，把底包、防火墙和 TCP 加速装好，再考虑节点和检测。

### 1.1 装 ufw 防火墙

```bash
apt update && apt install ufw -y
```

**提示**：`-y` 参数自动确认安装，适合无人值守操作。装完默认还没启用；真要开防火墙，先放行 22 端口再启用，别把自己 SSH 锁在外面。

### 1.2 装 sudo

```bash
apt install -y sudo
```

### 1.3 装 curl

```bash
apt install -y curl
```

### 1.4 装 unzip

```bash
apt update && apt install unzip -y
```

**提示**：`-y` 参数自动确认安装，适合无人值守操作。

### 1.5 装 BBR 加速

优化 TCP 拥塞控制，跑脚本前先确认内核支持。

```bash
bash <(curl -q -fsSL "https://raw.githubusercontent.com/Eric86777/vps-tcp-tune/refs/heads/main/install-alias.sh?$(date +%s)")
source ~/.bashrc
bbr
```

**提示**：安装完成后重新加载 shell 配置，再输入 `bbr` 即可启用；OpenVZ 等受限容器可能不支持 BBR，先确认虚拟化类型。

参考项目：[bbr 脚本项目地址](https://github.com/Eric86777/vps-tcp-tune)

## 2. 节点搭建

基础环境装好后，按需要选一个面板或一键脚本；两个不用同时装。

### 2.1 3X-ui 面板

```bash
bash <(curl -Ls https://raw.githubusercontent.com/mhsanaei/3x-ui/master/install.sh) v2.9.4
```

**提示**：安装后使用 `x-ui` 进入菜单管理；先把默认登录名、密码和面板路径改掉，再看安全组有没有放行端口。

### 2.2 sing-box 一键脚本

```bash
bash <(wget -qO- https://raw.githubusercontent.com/fscarmen/sing-box/main/sing-box.sh)
```

**提示**：安装完成后，输入 `sb` 进入菜单管理。操作演示可以看 [视频教程](https://www.youtube.com/watch?v=5-RZ4imFMHI)。

## 3. 检测脚本

测流媒体解锁、线路质量和 IP 质量用这些。脚本通常要跑一会儿，建议节点装完再测；结果会随当时线路和 IP 变化，别只看一次。

### 3.1 流媒体解锁检测

```bash
bash <(curl -sL Ip.Check.Place)
```

```bash
bash <(curl -L -s https://github.com/1-stream/RegionRestrictionCheck/raw/main/check.sh)
```

**提示**：第二条 `RegionRestrictionCheck` 准确度最高，优先用；第一条适合快速看个大概。

### 3.2 融合怪

```bash
bash <(wget -qO- --no-check-certificate https://gitlab.com/spiritysdx/za/-/raw/main/ecs.sh)
```

### 3.3 延迟测试

```bash
bash <(bash <(curl -Ls Net.Check.Place) -4)
```

IPv6 延迟检测：

```bash
bash <(bash <(curl -Ls Net.Check.Place) -6)
```

走 SOCKS5 代理检测流媒体：

```bash
bash <(curl -Ls https://IP.Check.Place) -x http://username:password@proxyserver:port
```

### 3.4 节点质量检测

NodeQuality：

```bash
bash <(curl -sL https://run.NodeQuality.com)
```

TCPQuality：

```bash
bash <(curl -fsSL https://tcpquality.ibsgss.uk/run)
```

## 4. WARP

给只有 IPv6 的机器加上 WARP 的 IPv4 出口。

```bash
wget -N https://gitlab.com/fscarmen/warp/-/raw/main/menu.sh && bash menu.sh 4
```

**提示**：获取成功后可使用 `warp h` 查看快捷指令菜单；机器本身 IPv4 正常的话，不用为了“加速”随便加 WARP，出口 IP 会跟着变。

## 5. IP 查询网站

查 IP 状态用这几个，买机器或换 IP 前后都可以对一遍：

- [当前IP](https://ip111.cn/)：看本机出口 IP 和基础归属。
- [IP纯净度检测](https://ping0.cc/)：看 IP 纯净度、风险标记。
- [IP延迟检测](https://www.itdog.cn/ping/)：从多地测延迟和丢包。
- [IP类型检测](https://www.ip2location.com/demo/102.207.41.245)：看下方的 `Usage Type` 那一行，区分家宽还是机房。

**提示**：IP 纯净度只是参考，不等于流媒体一定能解锁；换 IP 或改 DNS 后重新测一遍。

## 6. 容易错的地方

- 防火墙先放行 SSH 端口，再 `ufw enable`；顺序反了可能直接断联。
- 一键脚本来自第三方，执行前点开仓库看一眼源码，别闭眼复制。
- BBR 依赖内核和虚拟化权限，容器机、OpenVZ 可能不生效。
- 检测脚本耗时长，结果受当前线路和时间影响；换线路后要复测。
- IP 查询页只是参考，商家标注的“解锁”以实际检测结果为准。

## 参考资料

- [vps-tcp-tune（BBR 脚本）](https://github.com/Eric86777/vps-tcp-tune)
- [3X-ui](https://github.com/mhsanaei/3x-ui)
- [sing-box 一键脚本](https://github.com/fscarmen/sing-box)
- [WARP 脚本](https://gitlab.com/fscarmen/warp)
- [RegionRestrictionCheck](https://github.com/1-stream/RegionRestrictionCheck)
