---
title: A3 香港 VPS 实测：4 核 EPYC，磁盘能打但国内线路偏绕
date: 2026-12-22 09:45:00
updated:
tags: [香港VPS, VPS测评, EPYC, 网络测试]
categories: [VPS测评]
keywords: A3 香港 VPS, EPYC 7C13, 香港服务器测评, FIO 磁盘测试, 三网回程, CN2, CMIN2
description: 实测 A3 香港机：4 核 EPYC 7C13、12GB 内存、240GB 磁盘，CPU/磁盘/香港本地网络表现不错，但国内方向延迟高、绕路明显，不是 CN2/CMIN2 优化线路。
cover:
toc: true
ai: "A3 香港机实测：4 核 EPYC、12GB 内存，4K 随机约 4 千 IOPS，香港本地与国际出口很轻快,但电信/部分国内方向绕到 160–188ms，和 CN2、CMIN2 优化线路有明显差距"
---

这台 A3 香港机是日常在跑服务的机器，我按模块做了一轮实测：4 核 EPYC 7C13、12GB 内存、240GB 磁盘，Debian 13，IPv4/IPv6 双栈。测试时间是 2026-12-22 上午 09:03–09:35 CST，属于闲时，**没有覆盖晚高峰 20:00–23:00**。

需要先说清楚：这台机器的商家、套餐和续费价格没有提供，所以本文只按实测配置和表现写，不拿价格硬算性价比。测试 IP 已打码为 `154.19.43.*`。

## 先说结论

- **CPU 和磁盘是强项**：AMD EPYC 7C13，4 vCPU，单线程 sysbench 约 3124 events/s；4K 随机读写约 4,000 IOPS，1M 读写约 365–381MiB/s，AES-NI 正常开启。
- **香港本地与国际出口很轻快**：ping 1.1.1.1 约 0.8ms，Cloudflare 50MB 下载实测 117–188MB/s；香港本地访问腾讯、百度也在几毫秒级。
- **国内方向不是优化线路**：163、淘宝方向约 187ms；189.cn 连接 1.5s、首字 3.9s；10086 直接超时；电信骨干 202.97.1.1 平均约 161ms。mtr 看到走 NTT（AS2914）转 AS4134，不是 CN2 GIA / CMIN2 那种直连回程。
- **适合**：香港本地业务、API、轻量 Docker、国际中转；**不适合**：对大陆电信/联通/移动低延迟有要求的场景，或者冲着“三网优化”“CN2/CMIN2”来的用途。
- **没测到的部分**：流媒体/AI 解锁、晚高峰表现、完整 NetQuality 报告（脚本在 BGP 查询阶段跑了 240 秒超时）。这些不写成结论。

<details>
<summary>一、测试信息与测试限制</summary>
<table>
<tr><th>项目</th><th>实测信息</th></tr>
<tr><td>测试对象</td><td>A3 香港测试机（IPv4 已打码为 154.19.43.*）</td></tr>
<tr><td>测试时间</td><td>2026-12-22 09:03–09:35 CST（闲时）</td></tr>
<tr><td>系统</td><td>Debian GNU/Linux 13 (trixie)，内核 6.12.38+deb13-cloud-amd64</td></tr>
<tr><td>虚拟化</td><td>KVM / full，vCPU 4 核</td></tr>
<tr><td>配置</td><td>AMD EPYC 7C13、12GB RAM、2GB Swap、240GB virtio 盘</td></tr>
<tr><td>网络</td><td>IPv4 + IPv6，BBR 已开启，25 端口可连外网 SMTP</td></tr>
<tr><td>未覆盖</td><td>晚高峰 20:00–23:00、流媒体/AI 解锁、NetQuality 完整报告</td></tr>
</table>
</details>

<details>
<summary>二、系统、CPU 与虚拟化</summary>
<table>
<tr><th>项目</th><th>实测</th></tr>
<tr><td>CPU</td><td>AMD EPYC 7C13 64-Core Processor，4 vCPU，BogoMIPS 3992.46</td></tr>
<tr><td>虚拟化</td><td>KVM / full，Hypervisor vendor: KVM</td></tr>
<tr><td>CPU 指令集</td><td>aes、avx、avx2、sse4_1、sse4_2 均可见</td></tr>
<tr><td>内存 / Swap</td><td>11,967MiB / 2,047MiB（Swap 已启用，不是 0 Swap）</td></tr>
<tr><td>磁盘</td><td><code>/dev/vda</code> 240GB，挂载 <code>/</code>，可用 196GB；<code>ROTA=1</code>（virtio 下该标记不能单独当机械盘结论）</td></tr>
<tr><td>拥塞控制</td><td><code>bbr</code></td></tr>
<tr><td>负载 / Steal</td><td>load 0.00，vmstat 采样 <code>st=0</code>，未看到明显抢占</td></tr>
</table>
</details>

<details>
<summary>三、CPU、内存与加密性能</summary>
<table>
<tr><th>测试</th><th>结果</th></tr>
<tr><td>sysbench CPU（单线程 10s）</td><td>3124.46 events/s，总 31254 events，95th 0.35ms</td></tr>
<tr><td>sysbench 内存带宽</td><td>15,755.29 MiB/s（1M block，10GiB transferred）</td></tr>
<tr><td>OpenSSL AES-128-GCM（16KB）</td><td>约 3,472.6 MB/s</td></tr>
<tr><td>OpenSSL ChaCha20-Poly1305（16KB）</td><td>约 2,001.6 MB/s</td></tr>
</table>
<p>CPU 有 AES-NI，AES-GCM 实测明显快于 ChaCha20；这台机器不需要为了加密性能特意切 ChaCha20。4 核 EPYC 7C13 的单核和内存带宽对香港轻量业务、API、Docker 和中等并发是够用的。</p>
</details>

<details>
<summary>四、磁盘 I/O</summary>
<table>
<tr><th>测试</th><th>读</th><th>写</th></tr>
<tr><td>4K 随机混合（50/50，iodepth=16）</td><td>4017 IOPS / 15.7MiB/s</td><td>4024 IOPS / 15.7MiB/s</td></tr>
<tr><td>64K 随机混合</td><td>2046 IOPS / 128MiB/s</td><td>2045 IOPS / 128MiB/s</td></tr>
<tr><td>1M 随机混合</td><td>364 IOPS / 365MiB/s</td><td>380 IOPS / 381MiB/s</td></tr>
<tr><td>dd 顺序写（256MB，fdatasync）</td><td>-</td><td>235 MB/s</td></tr>
<tr><td>dd 顺序读（256MB，iflag=direct）</td><td>5.5 GB/s</td><td>-</td></tr>
</table>
<p><code>ROTA=1</code> 看起来像机械盘，但 4K 能到 4 千 IOPS、1M 能到 380MiB/s，实际不是拖后腿的机械盘表现；这里更像 virtio 虚拟磁盘的属性显示问题，不能按 <code>ROTA=1</code> 直接判 HDD。建站、Docker、小数据库都可以，但测试盘不是生产盘，重 IO 场景仍建议另挂云盘。</p>
</details>

<details>
<summary>五、网络线路与三网延迟</summary>
<table>
<tr><th>目标</th><th>结果</th></tr>
<tr><td>ping 1.1.1.1</td><td>avg 0.809ms，0% loss</td></tr>
<tr><td>ping 8.8.8.8</td><td>avg 0.885ms，0% loss</td></tr>
<tr><td>ping 119.29.29.29</td><td>avg 2.509ms，0% loss</td></tr>
<tr><td>ping 223.5.5.5</td><td>avg 858.2ms，20% loss</td></tr>
<tr><td>ping 202.97.1.1</td><td>avg 161.8ms，40% loss</td></tr>
<tr><td>ping www.qq.com / www.baidu.com</td><td>2.27ms / 0.60ms</td></tr>
<tr><td>ping www.163.com / www.taobao.com</td><td>187.2ms / 187.8ms</td></tr>
<tr><td>curl https://www.baidu.com</td><td>connect 4.8ms，TTFB 30.3ms</td></tr>
<tr><td>curl https://www.10010.com</td><td>connect 7.4ms，TTFB 185ms</td></tr>
<tr><td>curl https://www.taobao.com</td><td>connect 627ms，TTFB 6.0s</td></tr>
<tr><td>curl https://www.189.cn</td><td>connect 1.53s，TTFB 3.90s，HTTP 412</td></tr>
<tr><td>curl https://www.10086.cn</td><td>15 秒超时</td></tr>
<tr><td>Cloudflare 50MB 下载</td><td>117.6MB/s、188.1MB/s</td></tr>
</table>
<p>mtr 的 IPv4 路径里，访问 www.189.cn 经过 AS51847 → NTT（AS2914，新加坡节点）→ AS4134（202.97.66.30，约 130ms）→ 36.99.250.116（约 156ms）；访问 www.10010.com 则经过 AS749 / AS139341 方向。路径和延迟都说明：这台机的国内方向不是直连优化，部分目标绕得比较远。</p>
<p>说明：ping 的 40% loss / 20% loss 很可能是中间节点 ICMP 限速，不等于业务丢包；但 163/淘宝约 187ms、189.cn 和 10086 的 HTTP 超时是实际连接体验。完整 NetQuality 因 BGP 查询阶段超时没生成报告，因此上面只列原始 ping / mtr / curl 结果。</p>
</details>

<details>
<summary>六、IP、端口与解锁情况</summary>
<ul>
<li>IPv4：154.19.43.*，ipinfo 显示香港，AS210634 YSTRONTEK NETWORKS。</li>
<li>IPv6：2a14:67c1:a040:1::e74，ipwho.is 显示香港，AS213404 YesongIT-HKG-A（Suzhou Yesong Information Technology）。</li>
<li>25 端口：测试机到 smtp.gmail.com、smtp.qq.com、smtp.163.com 的 25 端口均可连接。</li>
<li>流媒体/AI 解锁：本次没有逐项测试，不把“IP 干净”“原生解锁”写成结论。</li>
</ul>
</details>

<details>
<summary>七、评分与适合谁</summary>
<table>
<tr><th>维度</th><th>分数</th><th>依据</th></tr>
<tr><td>CPU / 加密</td><td>4.5 / 5</td><td>EPYC 7C13 四核，单线程 3124 events/s，AES-NI 正常，AES-GCM 约 3.47GB/s</td></tr>
<tr><td>内存</td><td>4.5 / 5</td><td>12GB 内存 + 2GB Swap，内存带宽约 15.7GiB/s</td></tr>
<tr><td>磁盘</td><td>4.0 / 5</td><td>4K 约 4,000 IOPS，1M 约 380MiB/s；ROTA=1 但实测为 SSD 级表现</td></tr>
<tr><td>香港本地 / 国际</td><td>4.5 / 5</td><td>1.1.1.1 0.8ms，Cloudflare 50MB 117–188MB/s，QQ/百度低延迟</td></tr>
<tr><td>大陆方向线路</td><td>2.5 / 5</td><td>163/淘宝约 187ms，189.cn TTFB 3.9s，10086 超时；不是 CN2/CMIN2 优化</td></tr>
<tr><td>IP / 端口</td><td>3.5 / 5</td><td>IPv4/IPv6 双栈，25 端口开放；流媒体/AI 未测</td></tr>
<tr><td>商家透明度 / 性价比</td><td>—</td><td>本次未提供商家、套餐与续费价格，不评分</td></tr>
</table>
<p><strong>适合：</strong>香港本地服务、API、Docker、国际业务、对香港本地延迟敏感的转发。</p>
<p><strong>不适合：</strong>需要大陆三网低延迟、CN2 GIA/CMIN2/9929 优化线路，或者要求流媒体/AI 原生解锁的场景。买之前应先确认价格、流量是否双向计费、晚高峰回程质量。</p>
</details>

<details>
<summary>八、测试方法与复现命令</summary>
<pre><code># 基础信息
lscpu; free -m; swapon --show; lsblk -d -o NAME,SIZE,ROTA,MODEL,TRAN
cat /proc/sys/net/ipv4/tcp_congestion_control

# CPU / 内存 / 加密
sysbench cpu --threads=1 --time=10 run
sysbench memory --threads=1 --memory-block-size=1M --memory-total-size=10G --time=5 run
openssl speed -evp aes-128-gcm -seconds 3
openssl speed -evp chacha20-poly1305 -seconds 3

# 磁盘（限时，文件已删除）
fio --name=rand4k --filename=/var/tmp/fio.bin --size=512M --rw=randrw --rwmixread=50 --bs=4k --iodepth=16 --numjobs=1 --runtime=8 --time_based --group_reporting
fio --name=rand64k --filename=/var/tmp/fio.bin --size=512M --rw=randrw --rwmixread=50 --bs=64k --iodepth=16 --numjobs=1 --runtime=8 --time_based --group_reporting
fio --name=rand1m --filename=/var/tmp/fio.bin --size=512M --rw=randrw --rwmixread=50 --bs=1M --iodepth=8 --numjobs=1 --runtime=8 --time_based --group_reporting

# 网络
ping -4 -c 10 1.1.1.1
ping -4 -c 10 www.163.com
mtr -4 -rwz -c 5 -m 16 www.189.cn
curl -4 -o /dev/null -m 15 -w 'connect=%{time_connect} ttfb=%{time_starttransfer} total=%{time_total}\n' https://www.taobao.com
curl -o /dev/null -w '%{speed_download} B/s\n' 'https://speed.cloudflare.com/__down?bytes=50000000'</code></pre>
<p>原始输出保存在测试机的 <code>/root/vps-test/</code>，包含 sysbench、openssl、fio、mtr 和网络请求记录。</p>
</details>
