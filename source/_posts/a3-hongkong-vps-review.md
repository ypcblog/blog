---
title: VPS.Town HKG-A3 实测：4 核 EPYC，磁盘能打但三网偏科
date: 2026-12-22 09:45:00
updated: 2026-12-22 11:30:00
tags: [香港VPS, VPS测评, EPYC, VPS.Town, 网络测试]
categories: [VPS测评]
keywords: VPS.Town, HKG-A3, VDS.4H8G.标准型.HKG-A3, EPYC 7C13, 香港服务器测评, TcpQuality, NodeQuality
description: VPS.Town HKG-A3 实测：4 核 EPYC 7C13、12GB 内存、240GB 磁盘，年付 424 元；CPU/磁盘/香港本地网络不错，但 TcpQuality 显示联通很好、电信高重传、移动全部 failed。
cover:
toc: true
ai: "VPS.Town HKG-A3 实测：4 核 EPYC、12GB 内存、240GB 磁盘，4K 随机约 4–6 千 IOPS，年付 424 元；TcpQuality 显示联通回程很好，但电信 163 多数省份重传 28–52%，移动 31 省全部 failed，不是三网均衡线路"
---

这台 A3 是 VPS.Town 的 HKG-A3，套餐为 VDS.4H8G.标准型.HKG-A3：4 核 EPYC 7C13、12GB 内存（8G 免费升杯）、240GB 磁盘、3Gbps 共享带宽、4TB 月流量（双向计费），**年付 424 元，无优惠码**（约 35.3 元/月）。测试时间是 2026-12-22 上午 09:03–10:59 CST，属于闲时，**没有覆盖晚高峰 20:00–23:00**。

这轮测试补跑了 **NodeQuality** 和 **TcpQuality**；NodeQuality 里跳过 BGP/回程段（bgp.tools 对脚本 UA 有验证码限制，nexttrace 并发重试会卡很久），线路部分交给 TcpQuality。测试 IP 已打码为 `154.19.43.*`。

## 先说结论

- **CPU 和磁盘能打**：NodeQuality 硬件综合 64674 分（排名 28.8%）；Sysbench 单核 3102 / 多核 11912，Geekbench 5 单核 884 / 多核 2942；4K 随机 Q1 约 5.8k 读 / 3.9k 写，1M 顺序约 1.6–2.6GB/s。
- **香港本地与国际出口很轻快**：ping 1.1.1.1 约 0.8ms，Cloudflare 50MB 下载 117–188MB/s；香港本地访问腾讯、百度在几毫秒级。
- **三网严重偏科**：TcpQuality 里联通 4837 最好，31 省多数 0% 丢包、延迟 104–225ms；电信 163 很差，30 个省重传 28–52%，只有陕西 0%（但 222ms），青海 failed；移动 31 个省全部 failed，IPv4 回程基本不通。
- **IP 质量不错**：广播香港 IP，AS210634 苏州易松；多数据库风险评分低；TikTok/Disney+/Netflix/YouTube/Amazon 解锁，Reddit 受约束，ChatGPT 仅 APP；本地 25 端口出站可用。
- **适合**：联通用户、香港本地服务、API、国际业务；**不适合**：电信/移动用户做低延迟主力，或者冲着“三网优化/CN2/CMIN2”来的人。
- **没覆盖**：晚高峰、IPv6 回程、NodeQuality 的 NetQuality/回程段。

## 一、测试信息与套餐

<details>
<summary>展开：测试信息与套餐</summary>
<table>
<tr><th>项目</th><th>实测信息</th></tr>
<tr><td>商家 / 机房</td><td>VPS.Town · HKG-A3（香港）</td></tr>
<tr><td>套餐</td><td>VDS.4H8G.标准型.HKG-A3</td></tr>
<tr><td>配置</td><td>4 vCPU AMD EPYC 7C13、12GB RAM（8G 免费升杯）、240GB 磁盘、3Gbps 共享、4TB/月双向流量</td></tr>
<tr><td>价格 / 优惠码</td><td>年付 424 元（约 35.3 元/月）；无优惠码</td></tr>
<tr><td>测试时间</td><td>2026-12-22 09:03–10:59 CST（闲时）</td></tr>
<tr><td>系统</td><td>Debian GNU/Linux 13 (trixie)，内核 6.12.38+deb13-cloud-amd64；KVM</td></tr>
<tr><td>网络</td><td>IPv4 + IPv6，BBR 已开启</td></tr>
<tr><td>未覆盖</td><td>晚高峰 20:00–23:00、IPv6 回程</td></tr>
</table>
</details>

## 二、系统、CPU、内存与磁盘 I/O

<details>
<summary>展开：系统、CPU、内存与磁盘 I/O</summary>
<p><strong>系统、CPU 与虚拟化</strong></p>
<table>
<tr><th>项目</th><th>实测</th></tr>
<tr><td>CPU</td><td>AMD EPYC 7C13 64-Core Processor，4 vCPU</td></tr>
<tr><td>虚拟化</td><td>KVM / full，Virtio 网卡</td></tr>
<tr><td>CPU 指令集</td><td>AES-NI、AVX2、BMI1/2、VT-x/AMD-V、EPT/NPT 均可见</td></tr>
<tr><td>内存 / Swap</td><td>11.7GiB 可用量级 / 2GB Swap（已启用）</td></tr>
<tr><td>磁盘</td><td><code>/dev/vda</code> 240GB，可用 194GB；<code>ROTA=1</code> 为 virtio 标识，不能单独当机械盘结论</td></tr>
<tr><td>拥塞控制</td><td><code>bbr</code></td></tr>
<tr><td>负载 / Steal</td><td>load 0.22–0.54，vmstat 采样 <code>st=0</code></td></tr>
</table>

<p><strong>CPU、内存与加密性能</strong></p>
<table>
<tr><th>测试</th><th>结果</th></tr>
<tr><td>Sysbench CPU（单线程）</td><td>本机 3124 events/s；NodeQuality 单核 3102 / 多核 11912</td></tr>
<tr><td>Geekbench 5</td><td>单核 884 / 多核 2942</td></tr>
<tr><td>NodeQuality 硬件综合</td><td>64674 分，排名 28.8%</td></tr>
<tr><td>Sysbench 内存带宽</td><td>本机 15,755MiB/s；NodeQuality 读取 24,837MB/s、写入 17,690MB/s</td></tr>
<tr><td>OpenSSL AES-128-GCM（16KB）</td><td>约 3,472.6 MB/s</td></tr>
<tr><td>OpenSSL ChaCha20-Poly1305（16KB）</td><td>约 2,001.6 MB/s</td></tr>
</table>
<p>CPU 有 AES-NI，AES-GCM 实测明显快于 ChaCha20；不需要为了加密性能特意切 ChaCha20。4 核 EPYC 7C13 的单核和内存带宽对香港轻量业务、API、Docker 够用。</p>

<p><strong>磁盘 I/O</strong></p>
<table>
<tr><th>测试</th><th>读</th><th>写</th></tr>
<tr><td>本机 fio 4K 随机混合（50/50）</td><td>4017 IOPS / 15.7MiB/s</td><td>4024 IOPS / 15.7MiB/s</td></tr>
<tr><td>本机 fio 64K 随机混合</td><td>2046 IOPS / 128MiB/s</td><td>2045 IOPS / 128MiB/s</td></tr>
<tr><td>本机 fio 1M 随机混合</td><td>364 IOPS / 365MiB/s</td><td>380 IOPS / 381MiB/s</td></tr>
<tr><td>NodeQuality FIO 4K Q1</td><td>22.6MB/s / 5.8k IOPS</td><td>15.4MB/s / 3.9k IOPS</td></tr>
<tr><td>NodeQuality FIO 4K Q32</td><td>58.0MB/s / 15k IOPS</td><td>64.5MB/s / 17k IOPS</td></tr>
<tr><td>NodeQuality FIO 1M Q8</td><td>1553MB/s / 1.6k IOPS</td><td>2639MB/s / 2.6k IOPS</td></tr>
</table>
<p><code>ROTA=1</code> 看起来像机械盘，但 4K 能到 4k–17k IOPS、1M 能到 1.6–2.6GB/s，实际不是机械盘表现；这里更像 virtio 虚拟磁盘的属性显示问题。建站、Docker、小数据库都可以。</p>

<p><strong>NodeQuality 硬件质量体检报告（原报告内容）</strong></p>
<pre><code>++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

                          硬件质量体检报告：154.19.*.*

                    https://github.com/xykt/HardwareQuality

                    bash &lt;(curl -sL https://Check.Place) -H

            报告时间：2026-12-22 10:49:08 CST  脚本版本：v2026-12-12

++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

一、操作系统信息

容器/虚拟化：          KVM 虚拟机

架构：                 x86_64

操作系统/内核：        Debian GNU/Linux 12 (bookworm) 6.12.38+deb13-cloud-amd64

运行时间：             19 天 17 小时 14 分钟

负载：                 0.22, 0.34, 0.54

进程：                 3 用户，120 进程，18/171 活跃/总服务

区域设置：             C, UTF-8, Etc/UTC UTC +0000

二、主板信息

BIOS：    SeaBIOS, 版本1.16.0-4.module+el8.8.0+664+0a3d6c83

芯片组：  Intel 82371SB PIIX3 ISA [Natoma/Triton II]

          Intel 440FX - 82441FX PMC [Natoma]

网卡：    Red Hat, Inc. Virtio network device

三、CPU测评

CPU：     AMD EPYC 7C13 64-Core Processor 步进1 (25代) 32/64-bit

           ╚═ 4核心, 4线程, 1996.232MHz, 利用率3%

缓存：    L1d 128 KiB, L1i 128 KiB, L2 2 MiB, L3 1 GiB

指令集：   ✔ VT-x/AMD-V    ✔ AES-NI    ✔ AVX2    ✔ BMI1/2    ✔ EPT/NPT

Sysbench：单线程 3102.25     多线程 11912.89

GB5基准： J1900 N5105 N100 6700K 9900K 5900X 12900K 14900K 7713 7995WX

GB5单核：     |884

GB5多核：               |2942

详细结果：https://browser.geekbench.com/v5/cpu/24932032

五、内存测评

内存：    总容量 11.7 GB,  已用 0.9 GB(8%),  可用 10.8 GB(92%)

交换：    总容量 2.0 GB,  已用 0.0 GB(1%),  可用 2.0 GB(99%)

超开指标： ✘ 气球回收     ✘ KSM 复用

Sysbench：读取 24837.0 MB/s    写入 17690.0 MB/s    延迟 15438 ns

六、硬盘测评

硬盘：    数量 1,  总容量 237G,  已用容量 33G(13%),  可用容量 194G(87%)

测试设备：vda1(/r**t/v******t/n*2) -&gt; DISK

Fio测试： RND4K/Q1    IOPS||RND4K/Q32   IOPS||SEQ1M/Q1    IOPS||SEQ1M/Q8    IOPS

读取：    22.6MB/s    5.8k||58.0MB/s     15k||1649MB/s    1.6k||1553MB/s    1.6k

写入：    15.4MB/s    3.9k||64.5MB/s     17k||1528MB/s    1.5k||2639MB/s    2.6k

七、HQ硬件加权评分

项目：      总 分          CPU           GPU          内 存         硬 盘

分数：      64674    =    32744    +     N/A     +    22952    +    8978

排名：      28.8%         35.4%          N/A          22.7%         30.0%

================================================================================

今日硬件检测量：128；总检测量：275377。感谢使用xy系列脚本！

报告链接：https://Report.Check.Place/hardware/2C8S26TCB.svg</code></pre>
<p>NodeQuality 报告：<code>https://nodequality.com/r/qDdBCCv5RG4YjZoRjYjTW8rct3EF7vtp</code></p>
</details>

## 三、网络线路与三网实测

<details>
<summary>展开：网络线路与三网实测</summary>
<table>
<tr><th>目标</th><th>结果</th></tr>
<tr><td>ping 1.1.1.1</td><td>avg 0.809ms，0% loss</td></tr>
<tr><td>ping 8.8.8.8</td><td>avg 0.885ms，0% loss</td></tr>
<tr><td>ping 119.29.29.29</td><td>avg 2.509ms，0% loss</td></tr>
<tr><td>ping 202.97.1.1</td><td>avg 161.8ms，40% loss（ICMP 探测）</td></tr>
<tr><td>ping www.qq.com / www.baidu.com</td><td>2.27ms / 0.60ms</td></tr>
<tr><td>ping www.163.com / www.taobao.com</td><td>187.2ms / 187.8ms</td></tr>
<tr><td>Cloudflare 50MB 下载</td><td>117.6MB/s、188.1MB/s</td></tr>
</table>
<p><strong>TcpQuality IPv4 回程</strong>（统计 93 项：零丢包 26、1–20% 6、&gt;20% 61）：</p>
<table>
<tr><th>运营商</th><th>表现</th></tr>
<tr><td>联通</td><td>31 省全部正常回程；多数 0% 丢包，江苏/浙江/河南/湖北/湖南 4%，江西 12%；延迟约 104–225ms</td></tr>
<tr><td>电信</td><td>30 个省重传 28–52%；陕西 0% 但延迟 222ms；青海 failed；延迟约 146–222ms</td></tr>
<tr><td>移动</td><td>31 个省全部 failed（-1ms / 100%），当前 IPv4 回程基本不可用</td></tr>
</table>
<p>mtr 的 IPv4 路径里，访问 www.189.cn 经过 AS51847 → NTT（AS2914，新加坡节点）→ AS4134（202.97.66.30，约 130ms）→ 36.99.250.116（约 156ms）；结论是：<strong>联通方向能看，电信/移动不是优化线路。</strong></p>

<p><strong>TcpQuality IPv4 回程：</strong></p>
<p><img src="https://image.kytx.top/file/520blog/VPS-Town-HKG-A3实测/图二-TcpQuality-IPv4回程.png" alt="TcpQuality IPv4 回程" style="max-width:100%;height:auto;"></p>

<p><strong>TcpQuality IPv4 大包回程 / UDP 回程：</strong></p>
<p><img src="https://image.kytx.top/file/520blog/VPS-Town-HKG-A3实测/图三-TcpQuality-IPv4大包回程.png" alt="TcpQuality IPv4 大包回程" style="max-width:100%;height:auto;"></p>
<p><img src="https://image.kytx.top/file/520blog/VPS-Town-HKG-A3实测/图四-TcpQuality-UDP回程.png" alt="TcpQuality UDP 回程" style="max-width:100%;height:auto;"></p>
<p>TcpQuality 报告：<code>https://tcpquality.ibsgss.uk/r/51RwVskg0U</code></p>
</details>

## 四、IP 质量、解锁与端口

<details>
<summary>展开：IP 质量、解锁与端口</summary>
<ul>
<li>IPv4：154.19.43.*，香港，AS210634 Suzhou Yesong Information Technology；IP 类型为广播 IP。</li>
<li>IPv6：2a14:67c1:a040:1::e74，ipwho.is 显示香港，AS213404 YesongIT-HKG-A。</li>
<li>风险评分：IP2Location 3（低）、Scamalytics 0、ipapi 0.00%、AbuseIPDB 0、DB-IP 低；未被标记代理/Tor。</li>
<li>流媒体解锁：TikTok（ALISG）、Disney+（HK）、Netflix（HK）、YouTube（US）、Amazon Prime Video（HK）解锁；Reddit 受约束；ChatGPT 仅 APP（HK）。</li>
<li>25 端口：本地出站可用；邮件连通性测试中 Gmail/Outlook/Yahoo/Apple/QQ/163 等部分可用、部分不通；IP 黑名单数据库 423 项有效记录中 418 正常、3 标记、2 黑名单。</li>
</ul>

<p><strong>NodeQuality IP 质量体检报告（原报告内容）</strong></p>
<pre><code>########################################################################

                       IP质量体检报告：154.19.*.*

                   https://github.com/xykt/IPQuality

                bash &lt;(curl -sL https://Check.Place) -I

        报告时间：2026-12-22 10:53:24 CST  脚本版本：v2026-12-12

########################################################################

一、基础信息（Maxmind 数据库）

自治系统号：            AS210634

组织：                  Suzhou Yesong Information Technology Co., Ltd.

坐标：                  114°9′57″E, 22°15′28″N

地图：                  https://check.place/22.2578,114.1657,15,cn

城市：                  N/A

使用地：                [HK]香港, [AS]亚洲

注册地：                [US]美国

时区：                  Asia/Hong_Kong

IP类型：                 广播IP

二、IP类型属性

数据库：      IPinfo    ipregistry    ipapi    IP2Location   AbuseIPDB

使用类型：     机房        机房        商业        机房        机房

公司类型：     机房        家宽        机房        机房

三、风险评分

风险等级：      极低         低       中等       高         极高

IP2Location：   3|低风险

Scamalytics：  0|低风险

ipapi：    0.00%|极低风险

AbuseIPDB：    0|低风险

DB-IP：         |低风险

四、风险因子

库： IP2Location ipapi ipregistry DBIP Scamalytics ipdata IPinfo IPWHOIS

地区：    [HK]    [HK]    [CN]    [HK]    [HK]    [HK]    [HK]    [HK]

代理：     否      否      否      否      否      否      否      否

Tor：      否      否      否      无      否      否      否      否

VPN：      否      否      否      无      否      无      否      否

服务器：   是      是      是      无      否      否      是      是

滥用：     否      否      否      无      否      否      无      无

机器人：   否      否      无      否      否      无      无      无

五、流媒体及AI服务解锁检测

服务商：  TikTok   Disney+  Netflix Youtube  AmazonPV  Reddit   ChatGPT

状态：     解锁     解锁     解锁     解锁     解锁    受约束    仅APP

地区：    [ALISG]   [HK]     [HK]     [US]     [HK]     [HK]     [HK]

方式：     原生     原生     原生     原生     原生     原生     原生

六、邮局连通性及黑名单检测

本地25端口出站：可用

通信：-Gmail+Outlook+Yahoo+Apple-QQ+MailRU+AOL-GMX-MailCOM+163-Sohu+Sina

IP地址黑名单数据库：  有效 423   正常 418   已标记 3   黑名单 2

========================================================================

今日IP检测量：1054；总检测量：2806442。感谢使用xy系列脚本！

报告链接：https://Report.Check.Place/ip/1EC5V3DI7.svg</code></pre>
<p>NodeQuality IP 报告：<code>https://nodequality.com/r/qDdBCCv5RG4YjZoRjYjTW8rct3EF7vtp</code>（IP 质量部分）</p>
</details>

## 五、评分与适合谁

<details>
<summary>展开：评分与适合谁</summary>
<table>
<tr><th>维度</th><th>分数</th><th>依据</th></tr>
<tr><td>CPU / 加密</td><td>4.5 / 5</td><td>EPYC 7C13 四核，Sysbench 单核 3102，GB5 单核 884，AES-NI 正常</td></tr>
<tr><td>内存</td><td>4.5 / 5</td><td>12GB 内存 + 2GB Swap，内存读取约 24.8GB/s</td></tr>
<tr><td>磁盘</td><td>4.5 / 5</td><td>4K Q32 约 15k/17k IOPS，1M 约 1.6–2.6GB/s</td></tr>
<tr><td>香港本地 / 国际</td><td>4.5 / 5</td><td>1.1.1.1 0.8ms，Cloudflare 50MB 117–188MB/s</td></tr>
<tr><td>大陆联通方向</td><td>4.5 / 5</td><td>TcpQuality 31 省多数 0% 丢包，104–225ms</td></tr>
<tr><td>大陆电信 / 移动</td><td>1.0 / 5</td><td>电信 30 省重传 28–52%，移动 31 省全 failed</td></tr>
<tr><td>IP / 解锁</td><td>4.0 / 5</td><td>风险评分低，主流流媒体解锁；Reddit 受约束，ChatGPT 仅 APP</td></tr>
<tr><td>商家 / 性价比</td><td>4.0 / 5</td><td>VPS.Town 香港 HKG-A3，年付 424 元，无优惠码；4C12G/240G/4TB 这个价不算贵</td></tr>
</table>
<p><strong>适合：</strong>联通用户、香港本地服务、API、Docker、国际业务。</p>
<p><strong>不适合：</strong>电信/移动用户做大陆低延迟主力，或者要求三网均衡、CN2/CMIN2/9929 优化线路的场景。买之前先看自己宽带是哪家运营商。</p>
</details>
