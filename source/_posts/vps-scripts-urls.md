---
title: "VPS 常用脚本及网址"
date: 2026-12-17 22:22:00
tags: [VPS, 脚本, 工具, IP检测]
categories: [VPS]
keywords: VPS 常用命令, 3X-ui, sing-box, warp, 流媒体检测, 融合怪, IP 纯净度
description: VPS 开箱速查：初始化装包、BBR、3X-ui / sing-box 一键脚本，流媒体与延迟检测，warp 和 IP 纯净度检测站。
cover: /img/default_cover.jpg
ai: "VPS 到手先装基础包和 BBR,再贴几条一键脚本,流媒体解锁、融合怪、IP 纯净度检测全都有,收藏这一篇就够"
---

> 📌 转载整理自 [卡友通信的博客 - VPS 常用脚本及网址](https://blog.kytx.top/Hi/VPS%E5%B8%B8%E7%94%A8%E8%84%9A%E6%9C%AC%E5%8F%8A%E7%BD%91%E5%9D%80/)（版权归原作者）。命令均来自公开脚本，执行前请自行确认脚本来源。

这一篇是 VPS 开箱速查清单：从初始化、装面板、跑检测脚本到查 IP 纯净度，常用命令全收在这里，开新机器照着敲就行。

## 模块一：VPS基础环境

为 **VPS** 搭建打下基础，确保环境就绪。

### 1. 安装 ufw

更新软件包并安装 **ufw** 工具。

```bash
apt update && apt install ufw -y
```

**提示**：`-y` 参数自动确认安装，适合无人值守操作。

### 2. 安装 sudo

更新软件包并安装 **sudo** 工具。

```bash
apt install -y sudo
```

### 3. 安装 curl

更新软件包并安装 **curl** 工具。

```bash
apt install -y curl
```

### 4. 安装 unzip

更新软件包并安装 **unzip** 工具。

```bash
apt update && apt install unzip -y
```

**提示**：`-y` 参数自动确认安装，适合无人值守操作。

### 5. 安装 bbr 加速

安装 **bbr** 加速脚本，优化 VPS 网络 TCP 性能。

```bash
bash <(curl -q -fsSL "https://raw.githubusercontent.com/Eric86777/vps-tcp-tune/refs/heads/main/install-alias.sh?$(date +%s)")
source ~/.bashrc
bbr
```

**提示**：安装完成后执行 source ~/.bashrc（或 ~/.zshrc）重新加载配置，之后直接输入 `bbr` 即可启用加速。

参考项目：[bbr 脚本项目地址](https://github.com/Eric86777/vps-tcp-tune)

## 模块二：节点搭建命令

快速部署 **VPS节点**，轻松上手。

### 1. 3X-ui 安装

运行官方脚本安装 **3X-ui**。

```bash
bash <(curl -Ls https://raw.githubusercontent.com/mhsanaei/3x-ui/master/install.sh) v2.9.4
```

**提示**：安装后使用 `x-ui` 进入菜单管理。

### 2. 一键搭建指令

使用一键脚本部署 **sing-box**。

```bash
bash <(wget -qO- https://raw.githubusercontent.com/fscarmen/sing-box/main/sing-box.sh)
```

**提示**：安装完成后，输入 `sb` 进入菜单管理。请参考 [视频教程](https://www.youtube.com/watch?v=5-RZ4imFMHI) 获取详细操作指导。

## 模块三：测试命令

**检测VPS性能和网络状态**。

### 1. 流媒体检测

运行流媒体检测脚本。

```bash
bash <(curl -sL Ip.Check.Place)
```

```bash
bash <(curl -L -s https://github.com/1-stream/RegionRestrictionCheck/raw/main/check.sh)
```

**提示**：第二条命令准确度最高，推荐优先使用。

### 2. 融合怪指令

执行融合怪检测脚本。

```bash
bash <(wget -qO- --no-check-certificate https://gitlab.com/spiritysdx/za/-/raw/main/ecs.sh)
```

### 3. 延迟测试指令

**ipv4**延迟检测脚本。

```bash
bash <(bash <(curl -Ls Net.Check.Place) -4)
```

**ipv6**延迟检测脚本。

```bash
bash <(bash <(curl -Ls Net.Check.Place) -6)
```

**SOCKS5**节点流媒体检测脚本。

```bash
bash <(curl -Ls https://IP.Check.Place) -x http://username:password@proxyserver:port
```

### 4. 检测命令

**nodequality**脚本。

```bash
bash <(curl -sL https://run.NodeQuality.com)
```

**tcpquality**脚本。

```bash
bash <(curl -fsSL https://tcpquality.ibsgss.uk/run)
```

## 模块四：warp命令

**针对ipv6 主机获取warp ipv4**。

```bash
wget -N https://gitlab.com/fscarmen/warp/-/raw/main/menu.sh && bash menu.sh 4
```

**提示**：获取成功后可使用“**warp h**”查看快捷指令菜单。

## 模块五：IP常用网站

访问以下网站检测 **IP状态**。

- [当前IP](https://ip111.cn/)
- [IP纯净度检测](https://ping0.cc/)
- [IP延迟检测](https://www.itdog.cn/ping/)
- [IP类型检测](https://www.ip2location.com/demo/102.207.41.245) **提示**：关注下方“**Usage Type**”即可。
