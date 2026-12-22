---
title: VPS.Town HKG-A3 实测：4 核 EPYC，磁盘能打但三网偏科
date: 2026-12-22 09:45:00
updated: 2026-12-22 11:30:00
tags: [香港VPS, VPS测评, EPYC, VPS.Town, 网络测试]
categories: [VPS测评]
keywords: VPS.Town, HKG-A3, VDS.4H8G.标准型.HKG-A3, EPYC 7C13, 香港服务器测评, TcpQuality, NodeQuality
description: VPS.Town HKG-A3 实测：4 核 EPYC 7C13、12GB 内存、240GB 磁盘，年付 424 元；CPU/磁盘/香港本地网络不错，但 TcpQuality 显示联通很好、电信高重传、移动全部 failed。
cover: https://image.kytx.top/file/520blog/VPS-Town-HKG-A3实测/封面-VPS-Town-HKG-A3-贴纸版.webp
toc: true
ai: "VPS.Town HKG-A3 实测：4 核 EPYC、12GB 内存、240GB 磁盘，4K 随机约 4–6 千 IOPS，年付 424 元；TcpQuality 显示联通回程很好，但电信 163 多数省份重传 28–52%，移动 31 省全部 failed，不是三网均衡线路"
---

本次测评机器为 **VPS.Town HKG-A3**（香港），套餐为 VDS.4H8G.标准型.HKG-A3。

<table class="vps-plan">
<tr><th>项目</th><th>VDS.4H8G.标准型.HKG-A3</th></tr>
<tr><td>CPU</td><td>4 核 AMD EPYC 7C13</td></tr>
<tr><td>内存</td><td>12 GB RAM（8G 免费升杯）</td></tr>
<tr><td>硬盘</td><td>240 GB SSD</td></tr>
<tr><td>带宽</td><td>3 Gbps（共享）</td></tr>
<tr><td>流量</td><td>4TB(双向)/月</td></tr>
<tr><td>IPv4</td><td>1</td></tr>
<tr><td>IPv6</td><td>1</td></tr>
<tr><td>价格</td><td>424 元/年（约 35.3 元/月）</td></tr>
<tr><td>AFF 购买</td><td></td></tr>
<tr><td>直接购买</td><td><a href="https://vps.town/cart?fid=3&amp;gid=3" target="_blank" rel="noopener">vps.town</a></td></tr>
<tr><td>优惠码</td><td>无</td></tr>
</table>

## 省流总结

<table class="vps-kind">
<tr><th>性能机</th><th>线路机</th><th>落地机</th><th>普通机</th></tr>
<tr><td class="yes">✓</td><td class="no">✗</td><td class="no">✗</td><td class="no">✗</td></tr>
</table>

**为什么是性能机：**

<table class="vps-sum">
<tr><th>维度</th><th>实测</th></tr>
<tr><td>CPU</td><td>4 核 EPYC 7C13；Sysbench 单核 <span class="score">3102</span> / 多核 <span class="score">11912</span>，<br>Geekbench 5 单核 <span class="score">884</span> / 多核 <span class="score">2942</span></td></tr>
<tr><td>内存</td><td>12GB RAM（8G 免费升杯）；Sysbench 读取 <span class="score">24,837MB/s</span></td></tr>
<tr><td>硬盘</td><td>240GB SSD；4K 随机 <span class="score">5.8k</span> 读 / <span class="score">3.9k</span> 写 IOPS，1M 顺序 <span class="score">1.6–2.6GB/s</span></td></tr>
<tr><td>适用场景</td><td>Docker / 建站 / 数据库 / 香港本地与海外业务等</td></tr>
</table>

## 一、测试信息

<details>
<summary>展开：测试信息</summary>
<table>
<tr><th>项目</th><th>实测信息</th></tr>
<tr><td>系统</td><td>Debian GNU/Linux 13 (trixie)，内核 6.12.38+deb13-cloud-amd64；KVM</td></tr>
<tr><td>网络</td><td>IPv4 + IPv6，BBR 已开启</td></tr>
<tr><td>测试脚本</td><td>NodeQuality（硬件 + IP）、TcpQuality（IPv4）</td></tr>
<tr><td>未覆盖</td><td>晚高峰 20:00–23:00、IPv6 回程、NodeQuality 的 BGP/回程段</td></tr>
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

<style>
.nq-report{margin:16px auto;padding:16px 18px;background:#1b1b2b;border:1px solid #2a2a40;border-radius:10px;overflow-x:auto;width:fit-content;max-width:100%;box-sizing:border-box;}
.nq-report pre{margin:0 !important;padding:0 !important;background:transparent !important;border:0 !important;color:#c0caf5 !important;font-family:"DejaVu Sans Mono","SFMono-Regular",Consolas,monospace !important;font-size:13px !important;line-height:1.38 !important;white-space:pre !important;overflow:visible !important;box-shadow:none !important;min-height:0 !important;text-align:left !important;}
.nq-report code{background:transparent !important;padding:0 !important;color:inherit !important;border:0 !important;}
.nq-report span{font-family:inherit;}

.tq-report{margin:16px auto;padding:18px 24px;background:#20202d;border:1px solid #3a3947;border-radius:10px;overflow-x:auto;width:721px;max-width:100%;box-sizing:border-box;font-family:"DejaVu Sans Mono","SFMono-Regular",Consolas,monospace;font-size:13px;line-height:1.45;color:#d8d2b8;}
.tq-title{text-align:center;color:#75b8a6;font-weight:700;font-size:15px;margin:0 0 6px;}
.tq-meta{text-align:center;color:#8d887b;font-size:12px;line-height:1.5;}
.tq-section{text-align:center;color:#75b8a6;font-weight:700;font-size:15px;margin:12px 0 4px;}
.tq-summary{color:#75b8a6;margin:2px 0 6px;white-space:nowrap;}
.tq-udp-label{text-align:center;color:#75b8a6;margin:4px 0;}
.tq-foot{text-align:center;color:#8d887b;font-size:12px;margin-top:10px;white-space:nowrap;}
.tq-report table.tq-table{width:100% !important;border-collapse:collapse !important;margin:0 auto !important;background:transparent !important;border:0 !important;font-size:13px;}
.tq-report table.tq-table.tq-udp{width:85% !important;table-layout:fixed;margin:0 auto !important;}
.tq-report .tq-table.tq-udp th,.tq-report .tq-table.tq-udp td{padding:2px 8px !important;text-align:center !important;}
.tq-report .tq-table.tq-udp th:nth-child(n+2),.tq-report .tq-table.tq-udp td:nth-child(n+2){text-align:center !important;}
.tq-report .tq-table th{color:#75b8a6 !important;font-weight:700 !important;text-align:right;padding:1px 5px !important;border:0 !important;background:transparent !important;white-space:nowrap;}
.tq-report .tq-table td{text-align:right;padding:1px 5px !important;border:0 !important;background:transparent !important;white-space:nowrap;color:#d8d2b8;}
.tq-report .tq-table th:first-child,.tq-report .tq-table td:first-child{text-align:left;}
.tq-report table.tq-table:not(.tq-udp) th:nth-child(3),.tq-report table.tq-table:not(.tq-udp) th:nth-child(7),.tq-report table.tq-table:not(.tq-udp) th:nth-child(11),.tq-report table.tq-table:not(.tq-udp) td:nth-child(3),.tq-report table.tq-table:not(.tq-udp) td:nth-child(7),.tq-report table.tq-table:not(.tq-udp) td:nth-child(11){text-align:center !important;}
.tq-report table.tq-table:not(.tq-udp) th:nth-child(4),.tq-report table.tq-table:not(.tq-udp) th:nth-child(8),.tq-report table.tq-table:not(.tq-udp) th:nth-child(12),.tq-report table.tq-table:not(.tq-udp) td:nth-child(4),.tq-report table.tq-table:not(.tq-udp) td:nth-child(8),.tq-report table.tq-table:not(.tq-udp) td:nth-child(12){text-align:center !important;padding-left:0 !important;padding-right:0 !important;}
.tq-report table.tq-table:not(.tq-udp) th:nth-child(5),.tq-report table.tq-table:not(.tq-udp) th:nth-child(9),.tq-report table.tq-table:not(.tq-udp) td:nth-child(5),.tq-report table.tq-table:not(.tq-udp) td:nth-child(9){padding-left:2px !important;padding-right:22px !important;text-align:center !important;}
.tq-report .green{color:#87d88d !important;}.tq-report .yellow{color:#d8b96f !important;}.tq-report .red{color:#dc646d !important;}.tq-report .dim{color:#d8d2b8 !important;}.tq-report .cyan{color:#75b8a6 !important;}.tq-report .sep{color:#8d887b !important;}
</style>

<p><strong>NodeQuality 硬件质量体检报告（原报告内容）</strong></p>
<p><strong>测试时间：</strong>2026-12-22 09:03–10:59 CST（闲时）</p>
<div class="nq-report"><pre>++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
                          <span style="font-weight:700">硬件质量体检报告：</span><span style="color:#7dcfff;font-weight:700">154.19.*.*</span>
                    <span style="text-decoration:underline">https://github.com/xykt/HardwareQuality</span>
                    bash &lt;(curl -sL https://Check.Place) -H
            报告时间：2026-12-22 10:49:08 CST  脚本版本：v2026-12-12
++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
一、操作系统信息
<span style="color:#7dcfff">容器/虚拟化：          </span><span style="color:#9ece6a">KVM 虚拟机</span>
<span style="color:#7dcfff">架构：                 </span><span style="color:#9ece6a">x86_64</span>
<span style="color:#7dcfff">操作系统/内核：        </span><span style="color:#9ece6a">Debian GNU/Linux 12 (bookworm) 6.12.38+deb13-cloud-amd64</span>
<span style="color:#7dcfff">运行时间：             </span><span style="color:#9ece6a">19 天 17 小时 14 分钟</span>
<span style="color:#7dcfff">负载：                 </span><span style="color:#9ece6a">0.22</span><span style="color:#9ece6a">, 0.34</span><span style="color:#9ece6a">, 0.54</span>
<span style="color:#7dcfff">进程：                 </span><span style="color:#9ece6a">3 用户，120 进程，18/171 活跃/总服务</span>
<span style="color:#7dcfff">区域设置：             </span><span style="color:#9ece6a">C, UTF-8, Etc/UTC UTC +0000</span>
二、主板信息
<span style="color:#7dcfff">BIOS：    </span><span style="color:#9ece6a">SeaBIOS, 版本1.16.0-4.module+el8.8.0+664+0a3d6c83</span>
<span style="color:#7dcfff">芯片组：  </span><span style="color:#9ece6a">Intel 82371SB PIIX3 ISA [Natoma/Triton II]</span>
          <span style="color:#9ece6a">Intel 440FX - 82441FX PMC [Natoma]</span>
<span style="color:#7dcfff">网卡：    </span><span style="color:#9ece6a">Red Hat, Inc. Virtio network device</span>
三、CPU测评
<span style="color:#7dcfff">CPU：     </span><span style="color:#1b1b2b;background:#c0caf5;font-weight:700;text-decoration:underline">AMD EPYC 7C13 64-Core Processor 步进1 (25代) 32/64-bit</span>
          <span style="color:#1b1b2b;background:#c0caf5;font-weight:700"> ╚═ 4核心, 4线程, 1996.232MHz, 利用率3%</span><span style="background:#c0caf5">               </span>
<span style="color:#7dcfff">缓存：    </span><span style="color:#9ece6a">L1d 128 KiB, L1i 128 KiB, L2 2 MiB, L3 1 GiB</span>
<span style="color:#7dcfff">指令集：  </span><span style="background:#4f9d45"> ✔ VT-x/AMD-V </span>  <span style="background:#4f9d45"> ✔ AES-NI </span>  <span style="background:#4f9d45"> ✔ AVX2 </span>  <span style="background:#4f9d45"> ✔ BMI1/2 </span>  <span style="background:#4f9d45"> ✔ EPT/NPT </span>
<span style="color:#7dcfff">Sysbench：</span><span style="color:#9ece6a">单线程 3102.25     多线程 11912.89</span>
<span style="color:#7dcfff">GB5基准： </span><span style="background:#c53b53;font-style:italic">J1900 N5105 N100 670</span><span style="background:#d9822b;font-style:italic">0K 9900K 5900X 12900</span><span style="background:#4f9d45;font-style:italic">K 14900K 7713 7995WX</span>
<span style="color:#7dcfff">GB5单核： </span><span style="background:#c53b53">    </span><span style="color:#c0caf5;background:#c53b53;font-weight:700">|</span><span style="color:#f7768e;font-weight:700">884</span>
<span style="color:#7dcfff">GB5多核： </span><span style="background:#c53b53">              </span><span style="color:#c0caf5;background:#c53b53;font-weight:700">|</span><span style="color:#f7768e;font-weight:700">2942</span>
<span style="color:#7dcfff">详细结果：</span><span style="color:#9ece6a;text-decoration:underline">https://browser.geekbench.com/v5/cpu/24932032</span>
五、内存测评
<span style="color:#7dcfff">内存：    </span><span style="color:#1b1b2b;background:#c0caf5;font-weight:700;text-decoration:underline">总容量 11.7 GB,  已用 0.9 GB(8%),  可用 10.8 GB(92%)</span>
<span style="color:#7dcfff">交换：    </span><span style="color:#9ece6a">总容量 2.0 GB,  已用 0.0 GB(1%),  可用 2.0 GB(99%)</span>
<span style="color:#7dcfff">超开指标：</span><span style="background:#4f9d45"> ✘ 气球回收 </span>   <span style="background:#4f9d45"> ✘ KSM 复用 </span>
<span style="color:#7dcfff">Sysbench：</span><span style="color:#e0af68">读取 24837.0 MB/s</span>    <span style="color:#e0af68">写入 17690.0 MB/s</span>    <span style="color:#f7768e">延迟 15438 ns</span>
六、硬盘测评
<span style="color:#7dcfff">硬盘：    </span><span style="color:#1b1b2b;background:#c0caf5;font-weight:700;text-decoration:underline">数量 1,  总容量 237G,  已用容量 33G(13%),  可用容量 194G(87%)</span>
<span style="color:#7dcfff">测试设备：</span><span style="color:#9ece6a">vda1(/r**t/v******t/n*2) -&gt; DISK</span>
<span style="color:#7dcfff">Fio测试： RND4K/Q1    IOPS||RND4K/Q32   IOPS||SEQ1M/Q1    IOPS||SEQ1M/Q8    IOPS</span>
<span style="color:#7dcfff">读取：    </span><span style="background:#d9822b">22.6M</span><span style="color:#e0af68">B/s    5.8k</span><span style="color:#7dcfff">||</span><span style="background:#d9822b">58.0MB/</span><span style="color:#e0af68">s     15k</span><span style="color:#7dcfff">||</span><span style="background:#4f9d45">1649MB/s    1</span><span style="color:#9ece6a">.6k</span><span style="color:#7dcfff">||</span><span style="background:#d9822b">1553MB/s    1</span><span style="color:#e0af68">.6k</span>
<span style="color:#7dcfff">写入：    </span><span style="background:#d9822b">15.4M</span><span style="color:#e0af68">B/s    3.9k</span><span style="color:#7dcfff">||</span><span style="background:#d9822b">64.5MB/</span><span style="color:#e0af68">s     17k</span><span style="color:#7dcfff">||</span><span style="background:#4f9d45">1528MB/s    1</span><span style="color:#9ece6a">.5k</span><span style="color:#7dcfff">||</span><span style="background:#4f9d45">2639MB/s    2.</span><span style="color:#9ece6a">6k</span>
七、HQ硬件加权评分
<span style="color:#7dcfff">项目：      总 分          CPU           GPU          内 存         硬 盘  </span>
<span style="color:#7dcfff">分数：    </span><span style="color:#c0caf5;background:#3b8b9a;font-weight:700">  64674  </span>  <span style="color:#7dcfff;font-weight:700">=</span>  <span style="color:#c0caf5;background:#3b8b9a;font-weight:700">  32744  </span>  <span style="color:#7dcfff;font-weight:700">+</span>  <span style="color:#c0caf5;background:#3b8b9a;font-weight:700">   N/A   </span>  <span style="color:#7dcfff;font-weight:700">+</span>  <span style="color:#c0caf5;background:#3b8b9a;font-weight:700">  22952  </span>  <span style="color:#7dcfff;font-weight:700">+</span>  <span style="color:#c0caf5;background:#3b8b9a;font-weight:700">  8978   </span>
<span style="color:#7dcfff">排名：    </span><span style="color:#9ece6a;font-weight:700">  28.8%         35.4%          N/A          22.7%         30.0%  </span>
================================================================================
<span style="font-style:italic">今日硬件检测量：128；总检测量：275377。感谢使用xy系列脚本！ </span>
<span style="font-style:italic">报告链接：</span><span style="font-style:italic;text-decoration:underline">https://Report.Check.Place/hardware/2C8S26TCB.svg</span></pre></div>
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
<p><strong>TcpQuality 完整报告</strong></p>
<p><strong>TcpQuality · IPv4 回程</strong></p>
<p><strong>测试时间：</strong>2026-12-22 09:03–10:59 CST（闲时）</p>
<div class="tq-report">
<div class="tq-title">TcpQuality--最贴近你上网的综合体验</div>
<div class="tq-meta">GitHub项目链接 | 特价VPS补货TG频道：ibsgss | 感谢 Zstatic CDN 节点</div>
<div class="tq-meta">AS210634 Suzhou Yesong Information Technology Co., Ltd.    IP: 154.19.*.*</div>
<div class="tq-section">IPv4 回程</div>
<div class="tq-summary"><span class="cyan">统计摘要：</span>  <span class="green">零丢包: 26</span>    <span class="yellow">1-20%: 6</span>    <span class="red">&gt;20%: 61</span></div>
<table class="tq-table"><tr><th>三网概览</th><th></th><th>电信</th><th></th><th class="sep">/</th><th></th><th>联通</th><th></th><th class="sep">/</th><th></th><th>移动</th><th></th></tr><tr><td>河北</td><td class="dim">163</td><td class="yellow">176ms</td><td class="red">38%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">155ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>山西</td><td class="dim">163</td><td class="yellow">179ms</td><td class="red">40%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">153ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>辽宁</td><td class="dim">163</td><td class="yellow">198ms</td><td class="red">34%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">155ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>吉林</td><td class="dim">163</td><td class="yellow">198ms</td><td class="red">28%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">155ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>黑龙江</td><td class="dim">163</td><td class="yellow">200ms</td><td class="red">48%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">162ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>江苏</td><td class="dim">163</td><td class="yellow">171ms</td><td class="red">34%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">144ms</td><td class="yellow">4%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>浙江</td><td class="dim">163</td><td class="yellow">163ms</td><td class="red">28%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">146ms</td><td class="yellow">4%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>安徽</td><td class="dim">163</td><td class="yellow">170ms</td><td class="red">42%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">104ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>福建</td><td class="dim">163</td><td class="yellow">168ms</td><td class="red">46%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">174ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>江西</td><td class="dim">163</td><td class="yellow">165ms</td><td class="red">46%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">145ms</td><td class="yellow">12%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>山东</td><td class="dim">163</td><td class="yellow">183ms</td><td class="red">30%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">147ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>河南</td><td class="dim">163</td><td class="yellow">174ms</td><td class="red">32%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">142ms</td><td class="yellow">4%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>湖北</td><td class="dim">163</td><td class="yellow">177ms</td><td class="red">34%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">145ms</td><td class="yellow">4%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>湖南</td><td class="dim">163</td><td class="yellow">163ms</td><td class="red">42%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">164ms</td><td class="yellow">4%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>广东</td><td class="dim">163</td><td class="green">146ms</td><td class="red">44%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">225ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>海南</td><td class="dim">163</td><td class="green">150ms</td><td class="red">42%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">181ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>四川</td><td class="dim">163</td><td class="yellow">176ms</td><td class="red">48%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">122ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>贵州</td><td class="dim">163</td><td class="yellow">157ms</td><td class="red">42%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">173ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>云南</td><td class="dim">163</td><td class="yellow">160ms</td><td class="red">52%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">189ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>陕西</td><td class="dim">163</td><td class="yellow">222ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">157ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>甘肃</td><td class="dim">163</td><td class="yellow">182ms</td><td class="red">44%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">159ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>青海</td><td class="dim">failed</td><td class="yellow">188ms</td><td class="red">34%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">162ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>内蒙古</td><td class="dim">163</td><td class="yellow">182ms</td><td class="red">40%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">145ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>广西</td><td class="dim">163</td><td class="green">150ms</td><td class="red">50%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">176ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>西藏</td><td class="dim">163</td><td class="yellow">200ms</td><td class="red">38%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">193ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>宁夏</td><td class="dim">163</td><td class="yellow">193ms</td><td class="red">32%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">109ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>新疆</td><td class="dim">163</td><td class="yellow">195ms</td><td class="red">42%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">181ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>北京</td><td class="dim">163</td><td class="yellow">184ms</td><td class="red">42%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">141ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>天津</td><td class="dim">163</td><td class="yellow">184ms</td><td class="red">36%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">143ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>上海</td><td class="dim">163</td><td class="yellow">160ms</td><td class="red">36%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">162ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>重庆</td><td class="dim">163</td><td class="yellow">176ms</td><td class="red">28%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">170ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr></table>
<div class="tq-foot">报告时间：2026-12-22 10:58:55 CST（北京时间）    今日报告次数：188    累计报告次数：103380</div>
</div>

<p><strong>TcpQuality · IPv4 大包回程</strong></p>
<div class="tq-report">
<div class="tq-title">TcpQuality--最贴近你上网的综合体验</div>
<div class="tq-meta">GitHub项目链接 | 特价VPS补货TG频道：ibsgss | 感谢 Zstatic CDN 节点</div>
<div class="tq-meta">AS210634 Suzhou Yesong Information Technology Co., Ltd.    IP: 154.19.*.*</div>
<div class="tq-section">IPv4 大包回程</div>
<div class="tq-summary"><span class="cyan">统计摘要：</span>  <span class="green">零重传: 26</span>    <span class="yellow">1-20%: 6</span>    <span class="red">&gt;20%: 61</span></div>
<table class="tq-table"><tr><th>三网概览</th><th></th><th>电信</th><th></th><th class="sep">/</th><th></th><th>联通</th><th></th><th class="sep">/</th><th></th><th>移动</th><th></th></tr><tr><td>河北</td><td class="dim">163</td><td class="yellow">179ms</td><td class="red">36%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">153ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">CMI</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>山西</td><td class="dim">163</td><td class="yellow">182ms</td><td class="red">48%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">154ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">CMI</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>辽宁</td><td class="dim">163</td><td class="yellow">196ms</td><td class="red">32%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">158ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>吉林</td><td class="dim">163</td><td class="yellow">199ms</td><td class="red">36%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">157ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>黑龙江</td><td class="dim">163</td><td class="yellow">205ms</td><td class="red">30%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">165ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>江苏</td><td class="dim">163</td><td class="yellow">169ms</td><td class="red">44%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">144ms</td><td class="yellow">4%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>浙江</td><td class="dim">163</td><td class="yellow">165ms</td><td class="red">32%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">147ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>安徽</td><td class="dim">163</td><td class="yellow">171ms</td><td class="red">42%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">103ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>福建</td><td class="dim">163</td><td class="yellow">163ms</td><td class="red">46%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">177ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>江西</td><td class="dim">163</td><td class="yellow">170ms</td><td class="red">38%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">146ms</td><td class="yellow">4%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>山东</td><td class="dim">163</td><td class="yellow">179ms</td><td class="red">36%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">148ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>河南</td><td class="dim">163</td><td class="yellow">176ms</td><td class="red">36%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">142ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>湖北</td><td class="dim">163</td><td class="yellow">178ms</td><td class="red">46%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">148ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>湖南</td><td class="dim">163</td><td class="yellow">165ms</td><td class="red">42%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">162ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>广东</td><td class="dim">163</td><td class="green">147ms</td><td class="red">36%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">225ms</td><td class="yellow">8%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>海南</td><td class="dim">163</td><td class="yellow">158ms</td><td class="red">42%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">182ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>四川</td><td class="dim">163</td><td class="yellow">175ms</td><td class="red">40%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">121ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>贵州</td><td class="dim">163</td><td class="yellow">161ms</td><td class="red">40%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">169ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>云南</td><td class="dim">163</td><td class="yellow">169ms</td><td class="red">36%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">186ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>陕西</td><td class="dim">163</td><td class="yellow">224ms</td><td class="yellow">8%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">158ms</td><td class="yellow">4%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>甘肃</td><td class="dim">163</td><td class="yellow">186ms</td><td class="red">30%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">161ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>青海</td><td class="dim">163</td><td class="yellow">190ms</td><td class="red">38%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">163ms</td><td class="yellow">4%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>内蒙古</td><td class="dim">163</td><td class="yellow">183ms</td><td class="red">52%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">147ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>广西</td><td class="dim">163</td><td class="yellow">154ms</td><td class="red">38%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">176ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>西藏</td><td class="dim">163</td><td class="yellow">199ms</td><td class="red">48%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">193ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>宁夏</td><td class="dim">163</td><td class="yellow">195ms</td><td class="red">38%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">110ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>新疆</td><td class="dim">163</td><td class="yellow">196ms</td><td class="red">44%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">181ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>北京</td><td class="dim">163</td><td class="yellow">187ms</td><td class="red">46%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">139ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>天津</td><td class="dim">163</td><td class="yellow">184ms</td><td class="red">56%</td><td class="sep">/</td><td class="dim">4837</td><td class="green">141ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>上海</td><td class="dim">163</td><td class="yellow">163ms</td><td class="red">36%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">161ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr><tr><td>重庆</td><td class="dim">163</td><td class="yellow">178ms</td><td class="red">30%</td><td class="sep">/</td><td class="dim">4837</td><td class="yellow">168ms</td><td class="green">0%</td><td class="sep">/</td><td class="dim">failed</td><td class="red">-1ms</td><td class="red">100%</td></tr></table>
<div class="tq-foot">报告时间：2026-12-22 10:58:55 CST（北京时间）    今日报告次数：188    累计报告次数：103380</div>
</div>

<p><strong>TcpQuality · UDP 回程</strong></p>
<div class="tq-report">
<div class="tq-title">TcpQuality--最贴近你上网的综合体验</div>
<div class="tq-meta">GitHub项目链接 | 特价VPS补货TG频道：ibsgss | 感谢 Zstatic CDN 节点</div>
<div class="tq-meta">AS210634 Suzhou Yesong Information Technology Co., Ltd.    IP: 154.19.*.*</div>
<div class="tq-section">UDP 回程</div>
<div class="tq-udp-label">IPv4</div>
<table class="tq-table tq-udp"><colgroup><col style="width:22%"><col style="width:28%"><col style="width:28%"><col style="width:22%"></colgroup><tr><th>三网概览</th><th>电信</th><th>联通</th><th>移动</th></tr><tr><td>河北</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>山西</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>辽宁</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>吉林</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>黑龙江</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>江苏</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>浙江</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>安徽</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>福建</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>江西</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>山东</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>河南</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>湖北</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>湖南</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>广东</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>海南</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>四川</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>贵州</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>云南</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>陕西</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>甘肃</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>青海</td><td class="yellow">Hidden</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>内蒙古</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>广西</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>西藏</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>宁夏</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>新疆</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>北京</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>天津</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>上海</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr><tr><td>重庆</td><td class="dim">163</td><td class="dim">4837</td><td class="red">failed</td></tr></table>
<div class="tq-foot">报告时间：2026-12-22 10:58:55 CST（北京时间）    今日报告次数：188    累计报告次数：103380</div>
</div>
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
<p><strong>测试时间：</strong>2026-12-22 09:03–10:59 CST（闲时）</p>
<div class="nq-report"><pre>########################################################################
                       <span style="font-weight:700">IP质量体检报告：</span><span style="color:#7dcfff;font-weight:700">154.19.*.*</span>
                   <span style="text-decoration:underline">https://github.com/xykt/IPQuality</span>
                bash &lt;(curl -sL https://Check.Place) -I
        报告时间：2026-12-22 10:53:24 CST  脚本版本：v2026-12-12
########################################################################
一、基础信息（<span style="font-style:italic">Maxmind 数据库</span>）
<span style="color:#7dcfff">自治系统号：            </span><span style="color:#9ece6a">AS210634</span>
<span style="color:#7dcfff">组织：                  </span><span style="color:#9ece6a">Suzhou Yesong Information Technology Co., Ltd.</span>
<span style="color:#7dcfff">坐标：                  </span><span style="color:#9ece6a">114°9′57″E, 22°15′28″N</span>
<span style="color:#7dcfff">地图：                  </span><span style="color:#9ece6a;text-decoration:underline">https://check.place/22.2578,114.1657,15,cn</span>
<span style="color:#7dcfff">城市：                  </span><span style="color:#9ece6a">N/A</span>
<span style="color:#7dcfff">使用地：                </span><span style="color:#9ece6a">[HK]香港</span><span style="color:#9ece6a">, [AS]亚洲</span>
<span style="color:#7dcfff">注册地：                </span><span style="color:#9ece6a">[US]美国</span>
<span style="color:#7dcfff">时区：                  </span><span style="color:#9ece6a">Asia/Hong_Kong</span>
<span style="color:#7dcfff">IP类型：                </span><span style="color:#c0caf5;background:#c53b53;font-weight:700"> 广播IP </span>
二、IP类型属性
<span style="color:#7dcfff">数据库：   </span><span style="color:#7dcfff;font-style:italic">   IPinfo    ipregistry    ipapi    IP2Location   AbuseIPDB </span>
<span style="color:#7dcfff">使用类型： </span>   <span style="color:#c0caf5;background:#c53b53;font-weight:700"> 机房 </span>      <span style="color:#c0caf5;background:#c53b53;font-weight:700"> 机房 </span>      <span style="color:#c0caf5;background:#d9822b;font-weight:700"> 商业 </span>      <span style="color:#c0caf5;background:#c53b53;font-weight:700"> 机房 </span>      <span style="color:#c0caf5;background:#c53b53;font-weight:700"> 机房 </span>   
<span style="color:#7dcfff">公司类型： </span>   <span style="color:#c0caf5;background:#c53b53;font-weight:700"> 机房 </span>      <span style="color:#c0caf5;background:#4f9d45;font-weight:700"> 家宽 </span>      <span style="color:#c0caf5;background:#c53b53;font-weight:700"> 机房 </span>      <span style="color:#c0caf5;background:#c53b53;font-weight:700"> 机房 </span>   
三、风险评分
<span style="color:#7dcfff">风险等级：      </span><span style="color:#c0caf5;background:#4f9d45;font-style:italic">极低         低 </span><span style="color:#c0caf5;background:#d9822b;font-style:italic">      中等      </span><span style="color:#c0caf5;background:#c53b53;font-style:italic"> 高         极高</span>
<span style="color:#7dcfff">IP2Location：</span><span style="color:#c0caf5;font-weight:700">   </span><span style="color:#c0caf5;background:#4f9d45;font-weight:700">3|</span><span style="color:#9ece6a;font-weight:700">低风险</span>
<span style="color:#7dcfff">Scamalytics：</span><span style="color:#c0caf5;font-weight:700">  0</span><span style="color:#c0caf5;background:#4f9d45;font-weight:700">|</span><span style="color:#9ece6a;font-weight:700">低风险</span>
<span style="color:#7dcfff">ipapi：</span><span style="color:#c0caf5;font-weight:700">    0.00%</span><span style="color:#c0caf5;background:#4f9d45;font-weight:700">|</span><span style="color:#9ece6a;font-weight:700">极低风险</span>
<span style="color:#7dcfff">AbuseIPDB：</span><span style="color:#c0caf5;font-weight:700">    0</span><span style="color:#c0caf5;background:#4f9d45;font-weight:700">|</span><span style="color:#9ece6a;font-weight:700">低风险</span>
<span style="color:#7dcfff">DB-IP：</span><span style="color:#c0caf5;font-weight:700">         </span><span style="color:#c0caf5;background:#4f9d45;font-weight:700">|</span><span style="color:#9ece6a;font-weight:700">低风险</span>
四、风险因子
<span style="color:#7dcfff">库： </span><span style="color:#7dcfff;font-style:italic">IP2Location ipapi ipregistry DBIP Scamalytics ipdata IPinfo IPWHOIS</span>
<span style="color:#7dcfff">地区：  </span>  <span style="color:#9ece6a">[HK]</span>    <span style="color:#9ece6a">[HK]</span>    <span style="color:#9ece6a">[CN]</span>    <span style="color:#9ece6a">[HK]</span>    <span style="color:#9ece6a">[HK]</span>    <span style="color:#9ece6a">[HK]</span>    <span style="color:#9ece6a">[HK]</span>    <span style="color:#9ece6a">[HK]</span>
<span style="color:#7dcfff">代理：  </span>  <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>
<span style="color:#7dcfff">Tor：   </span>  <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 无 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>
<span style="color:#7dcfff">VPN：   </span>  <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 无 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 无 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>
<span style="color:#7dcfff">服务器：</span>  <span style="color:#f7768e;font-weight:700"> 是 </span>    <span style="color:#f7768e;font-weight:700"> 是 </span>    <span style="color:#f7768e;font-weight:700"> 是 </span>    <span style="color:#9ece6a;font-weight:700"> 无 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#f7768e;font-weight:700"> 是 </span>    <span style="color:#f7768e;font-weight:700"> 是 </span>
<span style="color:#7dcfff">滥用：  </span>  <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 无 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 无 </span>    <span style="color:#9ece6a;font-weight:700"> 无 </span>
<span style="color:#7dcfff">机器人：</span>  <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 无 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 否 </span>    <span style="color:#9ece6a;font-weight:700"> 无 </span>    <span style="color:#9ece6a;font-weight:700"> 无 </span>    <span style="color:#9ece6a;font-weight:700"> 无 </span>
五、流媒体及AI服务解锁检测
<span style="color:#7dcfff">服务商： </span><span style="color:#7dcfff;font-style:italic"> TikTok   Disney+  Netflix Youtube  AmazonPV  Reddit   ChatGPT </span>
<span style="color:#7dcfff">状态：    </span><span style="color:#c0caf5;background:#4f9d45"> 解锁 </span>   <span style="color:#c0caf5;background:#4f9d45"> 解锁 </span>   <span style="color:#c0caf5;background:#4f9d45"> 解锁 </span>   <span style="color:#c0caf5;background:#4f9d45"> 解锁 </span>   <span style="color:#c0caf5;background:#4f9d45"> 解锁 </span>  <span style="color:#c0caf5;background:#d9822b"> 受约束 </span>  <span style="color:#c0caf5;background:#d9822b"> 仅APP </span> 
<span style="color:#7dcfff">地区：   </span><span style="color:#9ece6a"> [ALISG]   [HK]     [HK]     [US]     [HK]     [HK]     [HK]   </span>
<span style="color:#7dcfff">方式：    </span><span style="color:#c0caf5;background:#4f9d45"> 原生 </span>   <span style="color:#c0caf5;background:#4f9d45"> 原生 </span>   <span style="color:#c0caf5;background:#4f9d45"> 原生 </span>   <span style="color:#c0caf5;background:#4f9d45"> 原生 </span>   <span style="color:#c0caf5;background:#4f9d45"> 原生 </span>   <span style="color:#c0caf5;background:#4f9d45"> 原生 </span>   <span style="color:#c0caf5;background:#4f9d45"> 原生 </span>  
六、邮局连通性及黑名单检测
<span style="color:#7dcfff">本地25端口出站：</span><span style="color:#9ece6a">可用</span>
<span style="color:#7dcfff">通信：</span><span style="color:#1b1b2b">-</span><span style="color:#c0caf5;background:#c53b53;font-weight:700">Gmail</span><span style="color:#1b1b2b">+</span><span style="color:#c0caf5;background:#4f9d45;font-weight:700">Outlook</span><span style="color:#1b1b2b">+</span><span style="color:#c0caf5;background:#4f9d45;font-weight:700">Yahoo</span><span style="color:#1b1b2b">+</span><span style="color:#c0caf5;background:#4f9d45;font-weight:700">Apple</span><span style="color:#1b1b2b">-</span><span style="color:#c0caf5;background:#c53b53;font-weight:700">QQ</span><span style="color:#1b1b2b">+</span><span style="color:#c0caf5;background:#4f9d45;font-weight:700">MailRU</span><span style="color:#1b1b2b">+</span><span style="color:#c0caf5;background:#4f9d45;font-weight:700">AOL</span><span style="color:#1b1b2b">-</span><span style="color:#c0caf5;background:#c53b53;font-weight:700">GMX</span><span style="color:#1b1b2b">-</span><span style="color:#c0caf5;background:#c53b53;font-weight:700">MailCOM</span><span style="color:#1b1b2b">+</span><span style="color:#c0caf5;background:#4f9d45;font-weight:700">163</span><span style="color:#1b1b2b">-</span><span style="color:#c0caf5;background:#c53b53;font-weight:700">Sohu</span><span style="color:#1b1b2b">+</span><span style="color:#c0caf5;background:#4f9d45;font-weight:700">Sina</span>
<span style="color:#7dcfff">IP地址黑名单数据库：  </span><span style="color:#7dcfff">有效 </span><span style="color:#7dcfff;font-weight:700">423   </span><span style="color:#9ece6a">正常 </span><span style="color:#9ece6a;font-weight:700">418   </span><span style="color:#e0af68">已标记 </span><span style="color:#e0af68;font-weight:700">3   </span><span style="color:#f7768e">黑名单 </span><span style="color:#f7768e;font-weight:700">2</span>
========================================================================
<span style="font-style:italic">今日IP检测量：1054；总检测量：2806442。感谢使用xy系列脚本！ </span>
<span style="font-style:italic">报告链接：</span><span style="font-style:italic;text-decoration:underline">https://Report.Check.Place/ip/1EC5V3DI7.svg</span></pre></div>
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

## 六、商家背景与上游调研

<details>
<summary>展开：商家背景与上游调研</summary>
<p><strong>1. 品牌定位与现状</strong></p>
<ul>
<li><strong>运营主体</strong>：<code>vps.town</code> 页脚写明 Operated by Suzhou Yesong Information Technology Co., Ltd.（苏州晔淞信息科技有限公司），公司站 yesongit.com 备案 <code>苏ICP备2022037412号-1</code>；苏州晔淞 2022-08-23 成立，团队起家是国内主机商喵云 MiaoVPS（2020-02-25 成立，官方口径 2020-03-01 起五年多），VPS.Town 是 2025 年拆出来的海外品牌。</li>
<li><strong>时间线</strong>：<code>vps.town</code> 域名 2025-02-06 在 Spaceship 注册（到期 2027-02-06）；2025-03-01 首发香港存储型「大盘鸡」；NodeSeek 商家号 2025-02 注册，到 2026-12-22 是 663 天、66 主题 / 497 评论。</li>
<li><strong>产品与网络</strong>：香港 HKG-A 可用区，官网列的国际线路有 RETN / EIE / HKIX / Cogent / HE / NTT / Telstra / PCCW / Lumen，HK-SG / JP / US 内网互通，官方宣传抗 DMCA。这条测评的 A3 是 HKG-A 标准型 VDS。</li>
<li><strong>支持渠道</strong>：主站工单、TG 群 <code>t.me/VPSTown</code>、通知频道 <code>@VPSTown_Notify</code>、投稿 bot <code>@vps_town_bot</code>、滥用邮箱 <code>abuse@yesongit.com</code>；文档站 docs.vps.town 公开维护公告与教程。</li>
</ul>

<p><strong>2. 合规与风控</strong></p>
<ul>
<li>ToS、隐私协议、ALR 条款、FAQ、维护公告都在 docs.vps.town 公开可查，不是一个只剩首页的「新面孔」。</li>
<li>退款条款写得比较细：24 小时内全额退；月付 7 天内按实际使用比例 90% 原路退，年付 30 天内 95%；剩余时长 ≥50% 可 100% 退到账户余额；网络资源用量超过总配额 20% 可拒绝退款；标注「不可退款」的优惠码订单不适用。</li>
<li>CPU 公平使用：连续 60 分钟使用率 >95% 会被限制到 70%，持续 60 分钟；香港电价高，官方 FAQ 自己也承认当前 CPU 性能不是强项。</li>
<li>SLA：ToS 第 11 条只说会提供服务等级协议、需要额外 SLA 时另行联系，没有公开固定赔付比例；历史维护公告的补偿是 3 倍维护时长（M01 补了 3 天）。</li>
</ul>

<p><strong>3. 上游 ASN 与母鸡还原</strong></p>
<ul>
<li><strong>IP 归属</strong>：这台机器的 IPv4 属于 AS210634 <code>YSTRONTEK-NETWORKS</code>（Suzhou Yesong Information Technology），ipinfo 定位香港；IPv6 走 AS213404。商家名下共 AS213404 / AS210634 / AS154155 三个 AS，APNIC LIR 会员。</li>
<li><strong>上游</strong>：按 RIPEstat 2026-12-21 的数据，AS210634 与 AS213404 的唯一邻居都是 AS51847 <code>Nearoute Limited</code>（香港本地），BGP 邻居里没有直接出现 Cogent / HE / NTT；官网列的那些线路更可能走本地交换/IX 或流量工程。</li>
<li><strong>母鸡平台</strong>：A3 跑在商家自建的 PVE 集群上——docs 里专门有「A3 VDS 上 PVE 8/9 虚拟机无法开机」的教程，且 guest 里能看到 VT-x/AMD-V（开了嵌套虚拟化）；NodeQuality 硬件报告显示 SeaBIOS 1.16.0 + Intel 440FX / PIIX3（QEMU i440fx 默认芯片组）+ Virtio 网卡 + AMD EPYC 7C13，4 核 4 线程 1996MHz。</li>
</ul>

<p><strong>4. 结论</strong></p>
<p>不是无名 reseller：有公司主体、有备案、有自己的 ASN 和公开文档，喵云系有五年运营历史；A3 是自建 PVE 切出来的 KVM，线路是香港国际线而不是大陆优化线。风险点是 VPS.Town 品牌本身才一年多（2025-03 首发），SLA 赔付没有明文，年付建议先小额试水、重要数据自己留备份。</p>
</details>
