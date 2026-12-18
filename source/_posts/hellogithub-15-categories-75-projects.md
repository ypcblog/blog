---
title: HelloGitHub 精选：15 类 75 个开源项目
date: 2026-12-18 09:30:00
tags: [开源, HelloGitHub, 工具推荐, 项目合集]
categories: 开源精选
keywords: HelloGitHub, 开源项目, 自托管, AI 工具, 效率工具, 项目推荐
description: 从 HelloGitHub 128 期、4305 个开源项目里筛出 75 个，按功能分成 15 类，每类最多 5 个；每类一张表，附标签、Star、竞品对比和部署建议。
cover: https://image.kytx.top/file/520blog/HelloGitHub精选-15类75个开源项目/封面-HelloGitHub精选.jpg
swiper_index: 2
top_group_index: 2
ai: "从 HelloGitHub 128 期、4305 个开源项目里精选 75 个,按功能分成 15 类、每类最多 5 个,每类一张表，带标签、Star、竞品对比和部署建议"
---

GitHub 上的开源项目太多，真到要装一个的时候，反而不知道从哪下手。

这篇的内容来源是 HelloGitHub 月刊：把 128 期里出现过的 4305 个项目去重，按功能重新分组，最后每类只留 5 个，凑成 15 类 75 个。取舍标准就三条：现在还在维护、装得上、对普通人有用。同类项目只留最能打的，宁缺毋滥。

> Star 数是 2026 年 12 月 18 日从 GitHub 抓的实时数据。「对比竞品」是跟同类项目比，不是云评测。

![选品流程：128 期月刊汇成 4305 个项目，分成 15 类，每类最多 5 个，最后留下 75 个](https://image.kytx.top/file/520blog/HelloGitHub精选-15类75个开源项目/图一-选品流程.jpg)

*图 1：选品流程——128 期月刊、4305 个去重项目，最后只留 15 类 75 个。*

**怎么用**：每个分类一张表，每类最多 5 个；表里的标签可以点，点开能看到所有带这个标签的项目（跨分类）。不想逐个看，直接翻到最后「先装哪几个」。

## 一、AI 助手

把模型接进聊天软件、装进桌面，或者做成能干活的智能体。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [OpenClaw](https://github.com/openclaw/openclaw) | 39.6 万 | [AI 助手](#tag-ai-助手) · [自托管](#tag-自托管) · [多平台](#tag-多平台) | 跑在自己电脑或服务器上的个人助手，能在 WhatsApp、Telegram、Slack 里干活 | 比 ChatGPT 网页版多了任意 IM 入口和本地工具权限；缺点是权限给大、token 烧得快 | ✅ 想手机里指挥 AI 干活 |
| [Hermes Agent](https://github.com/nousresearch/hermes-agent) | 27.4 万 | [AI 助手](#tag-ai-助手) · [自托管](#tag-自托管) · [Agent](#tag-agent) | 带技能库和长期记忆的 Agent，跨会话记住你的习惯 | 比 OpenClaw 更强调技能沉淀和记忆；但偏长期养成，不想折腾规则会嫌重 | ✅ 长期用、愿意养技能 |
| [Pi](https://github.com/earendil-works/pi) | 12.8 万 | [AI 助手](#tag-ai-助手) · [Agent](#tag-agent) · [开发框架](#tag-开发框架) | 搭 Agent 的极简工具箱，OpenClaw 就是基于它做的 | 比直接拿 OpenClaw 轻，适合自己拼；但只是底座，聊天、记忆、授权都得自己接 | 🤔 给开发者二次开发 |
| [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) | 29.7 万 | [AI 助手](#tag-ai-助手) · [Agent](#tag-agent) · [开发框架](#tag-开发框架) | DeepSeek 官方开源的插件化 Agent 框架，自带 Web 界面 | 比 LangChain 那类框架更偏完整 Agent 运行时；但出得晚，第三方插件还少 | ✅ 想自建 Agent 服务的团队 |
| [Jan](https://github.com/janhq/jan) | 4.7 万 | [AI 助手](#tag-ai-助手) · [本地模型](#tag-本地模型) · [桌面端](#tag-桌面端) | 本地模型和在线 API 都能接的桌面聊天客户端 | 比 Ollama 自带界面更像成品，可切在线模型；但多 Agent 和自动化不如 OpenClaw | ✅ 只想要个干净本地聊天窗 |

## 二、AI 编程

终端里的编码助手，以及把多个 Agent 管起来的工具。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [Claude Code](https://github.com/anthropics/claude-code) | 16.0 万 | [AI 编程](#tag-ai-编程) · [CLI](#tag-cli) · [开发工具](#tag-开发工具) | 待在终端里的 Claude 编码助手，能读整个代码库、改代码、跑命令 | 比 IDE 插件更懂跨文件任务；但要订阅或额度，误改代码也得自己 review | ✅ 重度编码首选 |
| [Gemini CLI](https://github.com/google-gemini/gemini-cli) | 11.0 万 | [AI 编程](#tag-ai-编程) · [CLI](#tag-cli) · [开发工具](#tag-开发工具) | Google 的终端 AI 编程工具，百万上下文、内置搜索和 MCP | 比 Claude Code 胜在超长上下文和搜索；但代码能力不一定更强，地区或额度受限 | ✅ 长文档、跨仓库搜索 |
| [Orca](https://github.com/stablyai/orca) | 19.2 万 | [AI 编程](#tag-ai-编程) · [Agent](#tag-agent) · [桌面端](#tag-桌面端) | 让 Claude Code、Codex 各开一个 git worktree 并行写，同屏比结果 | 比单开几个终端更整齐，还有手机看进度；但多 Agent 同时跑很吃内存和额度 | 🤔 多模型对比时用 |
| [CC-Switch](https://github.com/farion1231/cc-switch) | 16.2 万 | [AI 编程](#tag-ai-编程) · [多平台](#tag-多平台) · [效率](#tag-效率) | 给 Claude Code、Codex、Gemini CLI 一键换 API 渠道，还带故障转移 | 比手动改环境变量省事，还能看用量；但只解决入口切换，不提升模型上限 | ✅ 多家中转、官方混着用 |
| [Open Interpreter](https://github.com/openinterpreter/openinterpreter) | 6.9 万 | [AI 编程](#tag-ai-编程) · [CLI](#tag-cli) · [自动化](#tag-自动化) | 直接用自然语言让 LLM 在你本机写代码并执行 | 比 Cursor 更直接，能操作本机文件和终端；但权限太大，重要操作必须手动确认 | ⚠️ 沙箱、备份后才用 |

## 三、本地模型

从本地试模型、跑推理服务，到微调和搭 LLM 应用。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [Ollama](https://github.com/ollama/ollama) | 19.1 万 | [本地模型](#tag-本地模型) · [CLI](#tag-cli) · [自托管](#tag-自托管) | 本机一条命令拉模型、起服务，还带 OpenAI 兼容接口 | 比 llama.cpp 开箱，模型管理像 Docker；但吞吐和并发别指望，生产还是上 vLLM | ✅ 本地试模型第一站 |
| [llama.cpp](https://github.com/ggml-org/llama.cpp) | 14.0 万 | [本地模型](#tag-本地模型) · [CLI](#tag-cli) · [跨平台](#tag-跨平台) | 用 C++ 写的高性能推理引擎，量化模型在 CPU 和消费卡上跑 | 比 vLLM 轻，没显卡也能跑；但参数自己调，多用户服务能力弱 | ✅ 老机器、边缘设备 |
| [vLLM](https://github.com/vllm-project/vllm) | 9.9 万 | [本地模型](#tag-本地模型) · [AI 开发](#tag-ai-开发) · [自托管](#tag-自托管) | GPU 上跑高并发 LLM 服务，OpenAI 兼容 API | 比 Ollama 吞吐高得多，适合做 API；但吃 NVIDIA 显存，部署门槛高 | ✅ 有卡要自建 API |
| [Unsloth](https://github.com/unslothai/unsloth) | 8.4 万 | [本地模型](#tag-本地模型) · [AI 开发](#tag-ai-开发) · [Python](#tag-python) | 微调加速库，显存占用能降 70%–80%，单卡也能玩 | 比 Hugging Face 原生训练省显存；但只管训练，服务和量化部署要另接 | ✅ 单卡微调入门 |
| [LangChain](https://github.com/langchain-ai/langchain) | 15.1 万 | [AI 开发](#tag-ai-开发) · [开发框架](#tag-开发框架) · [Python](#tag-python) | 搭 LLM 应用的组件库：模型、工具、记忆、RAG 都包了 | 组件最全、教程多；但抽象重、版本变动快，简单项目会被绕晕 | 🤔 要搭 RAG 再看 |

## 四、开发工具

编辑器、终端、Git 和命令行效率工具。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [VS Code](https://github.com/microsoft/vscode) | 19.4 万 | [开发工具](#tag-开发工具) · [编辑器](#tag-编辑器) · [跨平台](#tag-跨平台) | 微软的开源编辑器，插件和远程开发最全 | 生态无敌、远程开发顺手；但 Electron 吃内存，大仓库插件开多了卡 | ✅ 默认编辑器 |
| [Neovim](https://github.com/neovim/neovim) | 10.4 万 | [开发工具](#tag-开发工具) · [编辑器](#tag-编辑器) · [CLI](#tag-cli) | Vim 的现代化分支，终端里高度可定制 | 比 VS Code 轻、SSH 里也能用；但要花时间配配置，新手门槛高 | ✅ 终端党、服务器改配置 |
| [Tabby](https://github.com/eugeny/tabby) | 7.6 万 | [开发工具](#tag-开发工具) · [SSH](#tag-ssh) · [跨平台](#tag-跨平台) | 跨平台终端加 SSH/SFTP 客户端，带分屏和主题 | 比 PuTTY、Xshell 好看，连接管理方便；但 Electron 内存大，插件不如 iTerm2 多 | ✅ 管理多台 SSH |
| [Lazygit](https://github.com/jesseduffield/lazygit) | 8.5 万 | [开发工具](#tag-开发工具) · [Git](#tag-git) · [CLI](#tag-cli) | 终端里的 Git 图形界面，暂存、提交、变基都能点 | 比记 git 命令直观，启动快；但复杂冲突还是得回命令行 | ✅ Git 新手、懒人 |
| [fzf](https://github.com/junegunn/fzf) | 8.5 万 | [开发工具](#tag-开发工具) · [CLI](#tag-cli) · [效率](#tag-效率) | 命令行模糊搜索，文件、历史、分支都能搜 | 比 grep、find 顺手，能接任何列表；但快捷键和预览要自己配 | ✅ 装完就回不去 |

## 五、自托管

把服务器面板、家庭云、容器管理一页装进自己机器。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [1Panel](https://github.com/1panel-dev/1panel) | 3.8 万 | [自托管](#tag-自托管) · [Docker](#tag-docker) · [运维](#tag-运维) | Linux 服务器管理面板：装应用、建站、证书、备份都在一个后台 | 比宝塔更开源、容器应用多；但面板本身占资源，暴露公网要做加固 | ✅ 自建服务器新手 |
| [CasaOS](https://github.com/icewhaletech/casaos) | 3.8 万 | [自托管](#tag-自托管) · [NAS](#tag-nas) · [Docker](#tag-docker) | 给 NAS、树莓派、小主机装的家庭云，应用商店加文件管理 | 比裸 Docker 好上手，适合家庭；但复杂网络、权限和多机编排不够用 | ✅ 家里旧电脑变 NAS |
| [Dockge](https://github.com/louislam/dockge) | 2.5 万 | [自托管](#tag-自托管) · [Docker](#tag-docker) · [运维](#tag-运维) | 专门管 docker-compose 的 Web 面板，直接编辑 yaml 启停更新 | 比 Portainer 轻，专注 compose 文件；但没有多机管理、监控和权限体系 | ✅ 手写 compose 的人 |
| [Glance](https://github.com/glanceapp/glance) | 3.9 万 | [自托管](#tag-自托管) · [Docker](#tag-docker) · [仪表盘](#tag-仪表盘) | 单文件自托管仪表盘，把 RSS、天气、服务状态聚合一页 | 比 Homarr、Homepage 配置更简单，单文件就能跑；但要多用户和权限就没有 | ✅ 浏览器首页 |
| [Home Assistant](https://github.com/home-assistant/core) | 9.3 万 | [自托管](#tag-自托管) · [智能家居](#tag-智能家居) · [自动化](#tag-自动化) | 把米家、HomeKit、Aqara、涂鸦等设备接进一个自动化中枢 | 设备兼容和自动化最强；但学习曲线陡，米家等云接入偶尔抽风 | ✅ 智能家居多品牌混用 |

## 六、监控运维

盯服务活着没、盯机器性能，以及把流量转进内网。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [Uptime Kuma](https://github.com/louislam/uptime-kuma) | 9.6 万 | [自托管](#tag-自托管) · [Docker](#tag-docker) · [监控](#tag-监控) | 监控网站和服务活着没，支持 HTTP、TCP、Ping 和几十种通知 | 比 Zabbix 轻太多，界面好看、中文全；但多节点和大规模指标不如 Prometheus 加 Grafana | ✅ 个人、小团队首选 |
| [Gatus](https://github.com/twin/gatus) | 1.3 万 | [自托管](#tag-自托管) · [Docker](#tag-docker) · [监控](#tag-监控) | YAML 写检查项的健康检查工具，按状态码、延迟、证书到期告警 | 比 Kuma 更适合 GitOps，配置就是 yaml；但没有图形化添加，通知渠道少一些 | ✅ 爱写 YAML 的 |
| [Netdata](https://github.com/netdata/netdata) | 8.2 万 | [监控](#tag-监控) · [运维](#tag-运维) · [Linux](#tag-linux) | 装完就有秒级 CPU、内存、磁盘、网络图表，带告警 | 比 Prometheus 开箱，零配置就有图；但每台都要 agent，长期存储和多机汇总要加 parent | ✅ 看机器性能 |
| [Traefik](https://github.com/traefik/traefik) | 6.6 万 | [自托管](#tag-自托管) · [Docker](#tag-docker) · [网络](#tag-网络) | 给容器和 K8s 用的反向代理，自动发现服务、自动签证书 | 比 Nginx 更懂容器，服务一变路由自动更新；但概念多，排错不如 Nginx 直观 | ✅ 容器多、想自动 HTTPS |
| [FRP](https://github.com/fatedier/frp) | 11.1 万 | [网络](#tag-网络) · [内网穿透](#tag-内网穿透) · [运维](#tag-运维) | 把内网机器端口映射到公网服务器，支持 TCP、UDP、HTTP | 比 ngrok 自控、免费、协议全；但得有公网服务器，安全策略要自己配 | ⚠️ 有公网机再上 |

## 七、文件同步

多设备同步、网盘聚合、备份和局域网互传。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [Syncthing](https://github.com/syncthing/syncthing) | 9.2 万 | [文件同步](#tag-文件同步) · [自托管](#tag-自托管) · [跨平台](#tag-跨平台) | 多台设备之间点对点同步文件夹，不经过中心服务器 | 比网盘更私密、免费；但没有 iOS 官方端，冲突文件要手动处理 | ✅ 多设备同步 |
| [rclone](https://github.com/rclone/rclone) | 6.2 万 | [文件同步](#tag-文件同步) · [备份](#tag-备份) · [CLI](#tag-cli) | 命令行版 rsync，能同步和挂载 S3、Google Drive、OneDrive 等几十种存储 | 支持的云最多，脚本化强；但命令多，双向同步配错容易覆盖 | ✅ 备份到云、挂载网盘 |
| [restic](https://github.com/restic/restic) | 3.8 万 | [备份](#tag-备份) · [CLI](#tag-cli) · [加密](#tag-加密) | 加密去重的增量备份工具，支持本地和各家对象存储 | 比 tar 强在加密、去重、快照；但没有 Web 界面，恢复要记命令 | ✅ 服务器备份必备 |
| [OpenList](https://github.com/openlistteam/openlist) | 2.6 万 | [自托管](#tag-自托管) · [文件管理](#tag-文件管理) · [Docker](#tag-docker) | 把阿里云盘、OneDrive、Google Drive 等挂成一个网页文件列表 | 比挂载盘省事，浏览器就能看；但依赖网盘风控，重要资料别只放一份 | 🤔 聚合网盘看片、下文件 |
| [LocalSend](https://github.com/localsend/localsend) | 10.5 万 | [文件传输](#tag-文件传输) · [跨平台](#tag-跨平台) · [局域网](#tag-局域网) | 同一 Wi-Fi 下手机和电脑互传文件，类似 AirDrop | 比微信、QQ 传文件快且不压缩；但必须同一局域网，传大文件看 Wi-Fi | ✅ 局域网互传 |

## 八、媒体影音

相册、电影、音乐、电子书和视频下载，全放自己硬盘。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [Immich](https://github.com/immich-app/immich) | 12.2 万 | [自托管](#tag-自托管) · [相册](#tag-相册) · [备份](#tag-备份) | 自建 Google Photos：手机自动备份、相册、人脸和地图搜索 | 体验最接近 Google Photos，功能更新快；但吃内存和硬盘，升级偶尔要手动迁移 | ✅ 有 NAS 就装 |
| [Jellyfin](https://github.com/jellyfin/jellyfin) | 6.1 万 | [自托管](#tag-自托管) · [媒体](#tag-媒体) · [Docker](#tag-docker) | 把本地电影剧集变成带封面简介的媒体库，多端播放 | 完全免费、硬件转码全；但刮削和客户端体验不如 Plex、Emby 稳 | ✅ 看电影 |
| [Navidrome](https://github.com/navidrome/navidrome) | 2.5 万 | [自托管](#tag-自托管) · [媒体](#tag-媒体) · [Docker](#tag-docker) | 自建音乐库，兼容 Subsonic 客户端 | 比 Jellyfin 更专注音乐、更轻；但播客、有声书和在线音乐生态弱 | ✅ 听本地音乐 |
| [Calibre](https://github.com/kovidgoyal/calibre) | 2.7 万 | [电子书](#tag-电子书) · [效率](#tag-效率) · [跨平台](#tag-跨平台) | 电子书管理、格式转换、元数据编辑、传送到阅读器 | 元数据和转格式最强；但界面像上个时代，多端同步要另配 calibre-web | ✅ 电子书多的人 |
| [yt-dlp](https://github.com/ytdl-org/youtube-dl) | 14.2 万 | [下载](#tag-下载) · [CLI](#tag-cli) · [视频](#tag-视频) | 命令行下载 YouTube 等上千个网站的视频 | 比 you-get 站点覆盖广、维护快；但只能命令行，平台反爬要常更新 | ✅ 离线收藏 |

## 九、设计创作

AI 绘图、UI 设计和录屏直播。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [ComfyUI](https://github.com/comfy-org/comfyui) | 15.2 万 | [AI 绘图](#tag-ai-绘图) · [本地模型](#tag-本地模型) · [自托管](#tag-自托管) | 节点拼工作流的 Stable Diffusion 界面，生成流程能存能复用 | 比 WebUI 可控、工作流能复现；但学习曲线陡，插件冲突常要修 | ✅ 认真玩 AI 绘图 |
| [Stable Diffusion WebUI](https://github.com/automatic1111/stable-diffusion-webui) | 16.5 万 | [AI 绘图](#tag-ai-绘图) · [本地模型](#tag-本地模型) · [自托管](#tag-自托管) | 老牌 Stable Diffusion WebUI，插件和模型多 | 上手直观、教程多；但界面重，复杂流程不如 ComfyUI 灵活 | 🤔 有老插件依赖再用 |
| [Fooocus](https://github.com/lllyasviel/fooocus) | 5.4 万 | [AI 绘图](#tag-ai-绘图) · [本地模型](#tag-本地模型) · [桌面端](#tag-桌面端) | 几乎不用调参的本地 AI 绘图软件，输入提示词就出图 | 比 SD WebUI 省心，出图稳；但批量、工作流和插件扩展弱 | ✅ 只想出图 |
| [Penpot](https://github.com/penpot/penpot) | 6.4 万 | [设计](#tag-设计) · [自托管](#tag-自托管) · [团队协作](#tag-团队协作) | 开源的 Figma 替代，做 UI、原型和多人协作 | 比 Figma 省钱、可自托管；但组件生态和性能还有差距 | ✅ 团队、自托管设计 |
| [OBS Studio](https://github.com/obsproject/obs-studio) | 8.1 万 | [视频](#tag-视频) · [录屏](#tag-录屏) · [跨平台](#tag-跨平台) | 免费开源的录屏和直播软件，场景、源、插件齐全 | 免费里最强，插件多；但设置项多，低配机器推流会卡 | ✅ 录屏直播 |

## 十、安全隐私

密码、搜索、去广告、远控和漏洞扫描。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [KeePassXC](https://github.com/keepassxreboot/keepassxc) | 3.1 万 | [密码管理](#tag-密码管理) · [安全](#tag-安全) · [跨平台](#tag-跨平台) | 本地加密的密码管理器，浏览器插件自动填充 | 比 1Password、Bitwarden 离线更安心、免费；但多端同步要自己用网盘同步密码文件 | ✅ 密码全本地 |
| [SearXNG](https://github.com/searxng/searxng) | 4.1 万 | [自托管](#tag-自托管) · [搜索](#tag-搜索) · [隐私](#tag-隐私) | 自建聚合搜索，把 70 多个引擎结果汇总且不追踪 | 比直接用 Google、Bing 私密；但上游引擎会限流、弹验证码，结果偶尔不全 | ✅ 不想被搜索追踪 |
| [Pi-hole](https://github.com/pi-hole/pi-hole) | 6.3 万 | [自托管](#tag-自托管) · [网络](#tag-网络) · [隐私](#tag-隐私) | 在路由器或 DNS 层给全屋设备去广告和跟踪域名 | 比浏览器插件覆盖全设备；但要改 DHCP 或 DNS，拦太狠会误伤 | ✅ 家里有 NAS、软路由 |
| [RustDesk](https://github.com/rustdesk/rustdesk) | 13.6 万 | [远程控制](#tag-远程控制) · [自托管](#tag-自托管) · [跨平台](#tag-跨平台) | 开源远程桌面，可自建中继和 ID 服务器 | 比向日葵、TeamViewer 便宜、可自托管；但复杂 NAT 下连接不如商业远控稳 | ✅ 自建远控 |
| [Trivy](https://github.com/aquasecurity/trivy) | 4.1 万 | [安全](#tag-安全) · [容器](#tag-容器) · [CLI](#tag-cli) | 扫容器镜像、依赖和配置里的漏洞 | 比 Clair 轻，镜像、文件系统、代码都能扫；但只报漏洞，修复和误报要自己判断 | ✅ CI 里必须加一步 |

## 十一、效率办公

PDF、在线小工具、RSS 和自动化。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [Stirling PDF](https://github.com/stirling-tools/stirling-pdf) | 9.9 万 | [自托管](#tag-自托管) · [Docker](#tag-docker) · [PDF](#tag-pdf) | 浏览器里的 PDF 工具箱：合并、拆分、压缩、转格式、加水印 | 比在线 PDF 网站安心，批量也不收钱；但超大型 PDF 和复杂编辑不如 Acrobat | ✅ 处理 PDF 不上传 |
| [IT-Tools](https://github.com/corentinth/it-tools) | 4.2 万 | [开发工具](#tag-开发工具) · [效率](#tag-效率) · [自托管](#tag-自托管) | 开发者常用的编码、哈希、正则、时间戳、换算工具合集 | 比到处找小网站快，能自托管；但都是单点小工具，专业需求还得专门软件 | ✅ 自用开发速查 |
| [RSSHub](https://github.com/diygod/rsshub) | 4.8 万 | [RSS](#tag-rss) · [自托管](#tag-自托管) · [效率](#tag-效率) | 给没有 RSS 的网站生成订阅源，源库非常大 | 比等网站官方 RSS 强，规则社区维护；但目标站一改版或风控就可能失效 | ✅ 重度 RSS 用户 |
| [Huginn](https://github.com/huginn/huginn) | 5.1 万 | [自动化](#tag-自动化) · [自托管](#tag-自托管) · [效率](#tag-效率) | 自托管自动化：监控网页、天气、消息，再按规则触发动作 | 比 n8n 宅、完全自控；但部署和写规则偏 Ruby 开发，连接器少 | 🤔 想玩自托管自动化 |
| [NocoDB](https://github.com/nocodb/nocodb) | 6.6 万 | [自托管](#tag-自托管) · [数据库](#tag-数据库) · [Docker](#tag-docker) | 把数据库变成 Airtable 式表格，带表单、看板、API | 比 Excel 多人协作好，直接接 SQL；但高级权限、自动化要企业版或自己补 | ✅ 小团队数据管理 |

## 十二、笔记知识

知识库、笔记、团队文档和书签稍后读。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [AFFiNE](https://github.com/toeverything/affine) | 8.3 万 | [自托管](#tag-自托管) · [笔记](#tag-笔记) · [知识库](#tag-知识库) | Notion 加白板合体的知识库：文档、表格、看板都能拼 | 比 Notion 多了白板、能自托管；但协同和移动端成熟度不如 Notion | ✅ 想自托管 Notion |
| [AppFlowy](https://github.com/appflowy-io/appflowy) | 8.1 万 | [笔记](#tag-笔记) · [知识库](#tag-知识库) · [跨平台](#tag-跨平台) | 本地优先的开源 Notion 替代，文档、表格、看板 | 比 Notion 轻、本地优先；但云同步和插件生态还在补 | ✅ 本地笔记 |
| [Joplin](https://github.com/laurent22/joplin) | 5.8 万 | [笔记](#tag-笔记) · [知识库](#tag-知识库) · [跨平台](#tag-跨平台) | Markdown 笔记加加密同步，能导入 Evernote | 比 Obsidian 更偏传统笔记加同步，加密省心；但界面和插件生态一般 | ✅ 多端同步、加密 |
| [Outline](https://github.com/outline/outline) | 4.2 万 | [自托管](#tag-自托管) · [团队协作](#tag-团队协作) · [知识库](#tag-知识库) | 团队 Wiki 和文档库，Markdown 编辑、权限和搜索齐全 | 比 MediaWiki 现代、好用；但要 Postgres、Redis、S3，部署偏重 | ✅ 团队知识库 |
| [Karakeep](https://github.com/karakeep-app/karakeep) | 3.1 万 | [自托管](#tag-自托管) · [书签](#tag-书签) · [AI](#tag-ai) | 自托管书签管理器，自动抓全文、截图，还能 AI 摘要打标签 | 比 Raindrop、Pocket 可自托管、归档更全；但 AI 要接模型，抓取也会吃资源 | ✅ 收藏党 |

## 十三、桌面工具

Windows 效率套件、截图、安卓控制、视频转码。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [PowerToys](https://github.com/microsoft/powertoys) | 14.2 万 | [Windows](#tag-windows) · [效率](#tag-效率) · [桌面端](#tag-桌面端) | 微软官方 Windows 小工具包：窗口布局、改键、取色、批量重命名 | 比装一堆小工具省心、微软维护；但只 Windows，个别模块会冲突 | ✅ Windows 必装 |
| [ShareX](https://github.com/sharex/sharex) | 4.2 万 | [Windows](#tag-windows) · [截图](#tag-截图) · [效率](#tag-效率) | Windows 截图、录屏、GIF，截完能直接编辑并上传图床 | 比系统截图强在自动化工作流；但只 Windows，配置项多 | ✅ 写教程、截图多 |
| [Flameshot](https://github.com/flameshot-org/flameshot) | 3.2 万 | [截图](#tag-截图) · [跨平台](#tag-跨平台) · [效率](#tag-效率) | 跨平台截图加箭头、文字、马赛克标注 | 比系统截图多了标注、马赛克，Linux 也能用；但长截图和录屏不是强项 | ✅ Linux、多平台截图 |
| [scrcpy](https://github.com/genymobile/scrcpy) | 15.8 万 | [Android](#tag-android) · [远程控制](#tag-远程控制) · [跨平台](#tag-跨平台) | 电脑连手机，USB 或 Wi-Fi 投屏并用键鼠控制 Android | 比投屏软件轻，不用 root、不用装 App；但得开 USB 调试，音频偶尔要额外设置 | ✅ 电脑管手机 |
| [HandBrake](https://github.com/handbrake/handbrake) | 2.5 万 | [视频](#tag-视频) · [转码](#tag-转码) · [跨平台](#tag-跨平台) | 开源视频转码压缩工具，预设多、跨平台 | 比在线转码私密、免费；但批量脚本化弱，4K 吃硬件 | ✅ 压视频 |

## 十四、通信推送

团队聊天、群机器人和给自己发通知。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [AstrBot](https://github.com/astrbotdevs/astrbot) | 4.9 万 | [聊天机器人](#tag-聊天机器人) · [AI](#tag-ai) · [自托管](#tag-自托管) | 接主流聊天平台的 LLM 机器人框架，带管理面板 | 比自己写 bot 省事，插件多；但平台协议容易掉线，重功能要写代码 | ✅ 想养个群机器人 |
| [Rocket.Chat](https://github.com/rocketchat/rocket.chat) | 4.7 万 | [自托管](#tag-自托管) · [团队 IM](#tag-团队-im) · [团队协作](#tag-团队协作) | 自托管 Slack：频道、私聊、文件、音视频集成 | 比 Slack 省钱、能自托管；但比 Mattermost 吃资源，企业功能分版本 | ✅ 团队要替代 Slack |
| [Mattermost](https://github.com/mattermost/mattermost) | 4.0 万 | [自托管](#tag-自托管) · [团队 IM](#tag-团队-im) · [团队协作](#tag-团队协作) | Go 写的团队聊天，频道、文件、搜索、多端齐全 | 比 Rocket.Chat 轻、部署简单；但界面和插件生态没那么花 | ✅ 轻量自建 IM |
| [Gotify](https://github.com/gotify/server) | 1.7 万 | [推送](#tag-推送) · [自托管](#tag-自托管) · [开发工具](#tag-开发工具) | 自托管推送：REST API 发消息，Web 和 Android 实时收 | 比邮件、短信直接，部署一个二进制就行；但客户端生态小，主要靠 Android | ✅ 自用告警推送 |
| [ntfy](https://github.com/binwiederhier/ntfy) | 3.6 万 | [推送](#tag-推送) · [自托管](#tag-自托管) · [跨平台](#tag-跨平台) | 用 PUT 或 POST 就能推通知，官方有 Android 和 iOS 客户端 | 比 Gotify 更适合脚本和监控告警，iOS 也有客户端；但 iOS 推送走中继，自建要配 | ✅ 脚本、CI 通知 |

## 十五、数据存储

单文件后端、分析库、内存库、向量库和对象存储。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得部署 |
| --- | --- | --- | --- | --- | --- |
| [PocketBase](https://github.com/pocketbase/pocketbase) | 6.2 万 | [自托管](#tag-自托管) · [后端](#tag-后端) · [数据库](#tag-数据库) | 一个可执行文件等于 SQLite 加 REST API、登录认证和管理后台 | 比手写 CRUD 快十倍，单文件好部署；但 SQLite 单机写入有上限，别做大流量核心库 | ✅ 小工具、原型后端 |
| [DuckDB](https://github.com/duckdb/duckdb) | 4.4 万 | [数据库](#tag-数据库) · [分析](#tag-分析) · [CLI](#tag-cli) | 嵌入式分析数据库，直接用 SQL 查 CSV、Parquet、JSON | 比 SQLite 适合分析、比 Spark 轻；但不适合多用户并发写和在线交易 | ✅ 本地数据分析 |
| [Dragonfly](https://github.com/dragonflydb/dragonfly) | 3.2 万 | [数据库](#tag-数据库) · [缓存](#tag-缓存) · [自托管](#tag-自托管) | Redis 和 Memcached 协议兼容的高性能内存数据库 | 比 Redis 单机吞吐高、内存利用率好；但少数模块和命令兼容性要测 | 🤔 高并发缓存再上 |
| [Milvus](https://github.com/milvus-io/milvus) | 4.7 万 | [数据库](#tag-数据库) · [向量数据库](#tag-向量数据库) · [AI](#tag-ai) | 面向向量相似度检索的数据库，做 RAG 和推荐常用 | 比 Faiss 多了增删改和持久化，规模化成熟；但组件多、运维重，小项目杀鸡用牛刀 | ✅ 认真做 RAG、向量检索 |
| [RustFS](https://github.com/rustfs/rustfs) | 3.7 万 | [对象存储](#tag-对象存储) · [自托管](#tag-自托管) · [S3](#tag-s3) | Rust 写的 S3 兼容对象存储，MinIO 的开源替代 | 比 MinIO 协议更友好、Rust 性能好；但项目新，生产案例和周边工具少 | 🤔 可测试，别急生产 |

## 十六、先装哪几个

75 个一次全装不现实，按场景挑 2–3 个先用起来就够了：

- **让 AI 真帮你干活**：OpenClaw（聊天软件里下指令）+ Ollama（本地跑模型）+ Claude Code（写代码）
- **有 NAS 或小主机**：Dockge（管容器）+ Uptime Kuma（盯服务）+ Syncthing（多端同步）+ Immich（备份照片）
- **天天处理文件**：Stirling PDF（PDF 工具）+ LocalSend（局域网传文件）+ restic（加密备份）
- **想搭自己的服务**：Traefik（自动 HTTPS 反代）+ Gatus（健康检查）+ ntfy（消息推送）
- **开发者日常**：VS Code + Tabby（SSH）+ fzf（模糊搜索）+ lazygit（Git 界面）

装之前想清楚三件事：要不要长期开机、数据放在哪、端口别直接裸露到公网。尤其 OpenClaw 这类能操作本机的，先把权限和备份弄好。

## 十七、最后交代几句

- 这份表偏「装了就能用」，HelloGitHub 里那些教程、清单、面试题没放进来；它们更偏阅读，不适合用「值不值得部署」来判断。
- Star 只代表热度，不代表适合你。没上榜的不一定差，只是每类只留 5 个，同类里被更全能或更专精的挤掉了。
有觉得该补进来的项目，或者哪个用着翻车了，直接在群里告诉我，下一版再调。
