---
title: "VPS 常用脚本及网址"
date: 2026-12-17 22:22:00
tags: [VPS, 脚本, 工具, IP检测]
categories: [VPS]
keywords: VPS 常用命令, 3X-ui, sing-box, warp, 流媒体检测, 融合怪, IP 纯净度
description: VPS 开箱速查：初始化装包、BBR、3X-ui / sing-box 一键脚本，流媒体与延迟检测，warp 和 IP 纯净度检测站。
cover: https://image.kytx.top/file/520blog/VPS常用脚本及网址/封面-VPS常用脚本及网址.webp
ai: "VPS 到手先装基础包和 BBR,再贴几条一键脚本,流媒体解锁、融合怪、IP 纯净度检测全都有,收藏这一篇就够"
---


这一篇是 VPS 开箱速查清单：从初始化、装面板、跑检测脚本到查 IP 纯净度，常用命令全收在这里，开新机器照着敲就行。

![VPS 五个模块速查](https://image.kytx.top/file/520blog/VPS常用脚本及网址/图一-VPS脚本速查.jpg)

*图 1：五个模块，一张图收好——基础环境、节点搭建、检测脚本、WARP、IP 查询。*

## 一、VPS 基础环境

开新机器先把这几个基础包装上。

### 1. 装 ufw 防火墙

```bash
apt update && apt install ufw -y
```

**提示**：`-y` 参数自动确认安装，适合无人值守操作。

### 2. 装 sudo

```bash
apt install -y sudo
```

### 3. 装 curl

```bash
apt install -y curl
```

### 4. 装 unzip

```bash
apt update && apt install unzip -y
```

**提示**：`-y` 参数自动确认安装，适合无人值守操作。

### 5. 装 BBR 加速

优化 TCP 拥塞控制，跑脚本前先确认内核支持。

```bash
bash <(curl -q -fsSL "https://raw.githubusercontent.com/Eric86777/vps-tcp-tune/refs/heads/main/install-alias.sh?$(date +%s)")
source ~/.bashrc
bbr
```

**提示**：安装完成后执行 source ~/.bashrc（或 ~/.zshrc）重新加载配置，之后直接输入 `bbr` 即可启用加速。

参考项目：[bbr 脚本项目地址](https://github.com/Eric86777/vps-tcp-tune)

## 二、节点搭建命令

### 1. 3X-ui 面板

```bash
bash <(curl -Ls https://raw.githubusercontent.com/mhsanaei/3x-ui/master/install.sh) v2.9.4
```

**提示**：安装后使用 `x-ui` 进入菜单管理。

### 2. sing-box 一键脚本

```bash
bash <(wget -qO- https://raw.githubusercontent.com/fscarmen/sing-box/main/sing-box.sh)
```

**提示**：安装完成后，输入 `sb` 进入菜单管理。请参考 [视频教程](https://www.youtube.com/watch?v=5-RZ4imFMHI) 获取详细操作指导。

## 三、检测脚本

测流媒体解锁、线路质量和 IP 质量用这些。

### 1. 流媒体解锁检测

```bash
bash <(curl -sL Ip.Check.Place)
```

```bash
bash <(curl -L -s https://github.com/1-stream/RegionRestrictionCheck/raw/main/check.sh)
```

**提示**：第二条命令准确度最高，推荐优先使用。

### 2. 融合怪（YABS 党熟悉的那个）

```bash
bash <(wget -qO- --no-check-certificate https://gitlab.com/spiritysdx/za/-/raw/main/ecs.sh)
```

### 3. 延迟测试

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

### 4. 节点质量检测

NodeQuality：

```bash
bash <(curl -sL https://run.NodeQuality.com)
```

TCPQuality：

```bash
bash <(curl -fsSL https://tcpquality.ibsgss.uk/run)
```

## 四、WARP

给只有 IPv6 的机器加上 WARP 的 IPv4 出口。

```bash
wget -N https://gitlab.com/fscarmen/warp/-/raw/main/menu.sh && bash menu.sh 4
```

**提示**：获取成功后可使用“**warp h**”查看快捷指令菜单。

## 五、IP 查询网站

查 IP 状态用这几个：

- [当前IP](https://ip111.cn/)
- [IP纯净度检测](https://ping0.cc/)
- [IP延迟检测](https://www.itdog.cn/ping/)
- [IP类型检测](https://www.ip2location.com/demo/102.207.41.245)（看下方的 Usage Type 那一行）
