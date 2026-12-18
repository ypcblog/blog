---
title: 开源 Agent Skills 精选：11 类 53 个值得装的技能包
date: 2026-12-18 09:45:00
tags: [Agent Skills, AI 编程, Claude Code, 开源, 工具推荐]
categories: 开源精选
keywords: Agent Skills, Claude Code, Codex, Cursor, SKILL.md, AI 编程, 技能包
description: 给 Claude Code、Codex、Cursor 这类 AI 编程助手用的开源 Agent Skills 合集：11 类 53 个，同类交叉比较后留下值得装的。
cover: https://image.kytx.top/file/520blog/开源Agent-Skills精选-10类44个技能包/封面-AgentSkills-贴纸版.webp
swiper_index: 3
top_group_index: 3
ai: "从官方合集、编程工作流、前端设计到视频和写作，收录 53 个开源 Agent Skills,按用途分成 11 类，同类交叉比较后留下值得装的,教你 Skill 怎么工作、怎么装，再附一张表挑着装"
---

上一篇「75 个开源项目」收的是能装能跑的工具，这篇换个方向：收 **Agent Skills** —— 给 Claude Code、Codex、Cursor 这类 AI 编程助手用的「技能包」。

一个 Skill 不是模型，也不是 MCP 服务；本质是一个文件夹，核心是 `SKILL.md`（name、description 加正文），旁边可以带 scripts、references、assets。Agent 启动时只读每个 skill 的名称和描述，匹配到任务才展开正文——所以装很多，也不会一上来就把上下文撑爆。

想自己逛，这几个是类似 HelloGitHub 的集散地：

- [anthropics/skills](https://github.com/anthropics/skills)：官方示例库，想学 SKILL.md 怎么写先看它
- [VoltAgent/awesome-agent-skills](https://github.com/VoltAgent/awesome-agent-skills)：1000+ 人工精选，覆盖官方团队和社区
- [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills)：1000+ 分类清单，找具体用途方便
- [skills.sh](https://skills.sh)：按安装量排行的目录站，能看到最近大家到底在装什么

**装法**：用 npx skills add <owner/repo> 安装（需要 Node 22.20+；加 -g 全局装；npx skills find 搜索）；Claude Code 里也可以执行 /plugin marketplace add anthropics/skills。更省事的做法是先装 npx skills 这个 CLI，再用它统一管理来源。

这篇挑了 11 类 53 个；同类放在一张表里横向比较，能打的才留下，不设固定名额。Star 是 2026 年 12 月 18 日从 GitHub 抓的实时数据。表里的标签照样能点，点开就是所有带这个标签的 skill。**同一类里按 Star 从高到低排**。

![Skill 工作流：技能文件夹、SKILL.md、启动读简介、匹配任务才展开并执行](https://image.kytx.top/file/520blog/开源Agent-Skills精选-10类44个技能包/图一-Skill工作流-说明图版.webp)

*图 1：一个 Skill 的工作流——文件夹加 SKILL.md，启动只读简介，匹配任务才展开正文和资源；按需加载，省上下文。*

## 一、官方与合集

先别急着装，这几个地方是找 skill 的总入口。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得安装 |
| --- | --- | --- | --- | --- | --- |
| [anthropics/skills](https://github.com/anthropics/skills) | 20.9 万 | [官方](#tag-官方) · [合集](#tag-合集) · [文档](#tag-文档) | Anthropic 官方 Skill 示例库，带 SKILL.md 规范、模板和文档技能 | 最权威、规范跟得最紧；但偏示例和文档能力，不是每样都开箱即用 | ✅ 先读它学结构 |
| [awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills) | 8.2 万 | [合集](#tag-合集) · [导航](#tag-导航) | 1000+ Claude Skills 和插件的分类清单，文档、开发、数据、营销都有 | 覆盖最杂、按用途分类好逛；但量大质量参差，要自己筛 | ✅ 找灵感先翻它 |
| [skills (npx skills)](https://github.com/vercel-labs/skills) | 4.4 万 | [合集](#tag-合集) · [工具](#tag-工具) · [CLI](#tag-cli) | npx skills 命令行：找、装、同步 skill 到 Claude Code、Codex、Cursor 等 75+ 工具 | 比手动拷文件夹省事，还能全局装和锁版本；但要 Node 22.20+，团队最好统一来源 | ✅ 装 skill 的统一入口 |
| [awesome-agent-skills](https://github.com/VoltAgent/awesome-agent-skills) | 3.8 万 | [合集](#tag-合集) · [导航](#tag-导航) | 1000+ 由官方团队和社区提交的 Agent Skills，人工精选 | 比批量生成的仓库靠谱，官方大厂覆盖多；但仍要自己看 SKILL.md 质量 | ✅ 当清单逛 |
| [agent-skills](https://github.com/vercel-labs/agent-skills) | 3.6 万 | [官方](#tag-官方) · [合集](#tag-合集) · [前端](#tag-前端) | Vercel 官方技能包：React 最佳实践、Web 设计规范、部署优化 | 和 Vercel 项目最贴、规范新；不做 Vercel 用途会窄一些 | ✅ 写前端、用 Vercel 必装 |

## 二、编程工作流

让 AI 从「直接写代码」变成「先想清楚再动手」。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得安装 |
| --- | --- | --- | --- | --- | --- |
| [mattpocock/skills](https://github.com/mattpocock/skills) | 35.1 万 | [编程](#tag-编程) · [工作流](#tag-工作流) | Matt Pocock 的编码技能包：需求对齐、TDD、诊断、拆任务 | 比通用 prompt 更像老师傅带；偏 TypeScript 和前端习惯，别的栈要调 | ✅ 想要可靠工作流 |
| [superpowers](https://github.com/obra/superpowers) | 34.0 万 | [编程](#tag-编程) · [工作流](#tag-工作流) | 给 AI 编程工具套完整开发流程：设计、规划、实现一步步走 | 比一句提示词稳，流程完整；但步骤多，小改动会显得重 | ✅ 做大功能、重构 |
| [karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | 24.2 万 | [编程](#tag-编程) · [工作流](#tag-工作流) · [规范](#tag-规范) | 把 Karpathy 对 LLM 编码的观察压成四条行为规范 | 轻量、装上就生效；但只管原则，不管具体流程 | ✅ 每个项目都该装 |
| [ponytail](https://github.com/dietrichgebert/ponytail) | 21.5 万 | [编程](#tag-编程) · [代码质量](#tag-代码质量) | 让 AI 少写代码、防过度工程的技能，作者称能省 54% 代码量 | 比 Karpathy 更激进地砍代码；简单任务可能砍过头 | 🤔 嫌 AI 写太多时 |
| [spec-kit](https://github.com/github/spec-kit) | 15.6 万 | [编程](#tag-编程) · [工作流](#tag-工作流) · [官方](#tag-官方) | GitHub 官方的 Spec-Driven Development 工具包：先写清规格，再让 AI 照着实现 | 比 superpowers 更强调先立规格和验收标准，流程产物清楚；但步骤多、小改动嫌重 | ✅ 做需求明确的正式功能 |
| [caveman](https://github.com/juliusbrussee/caveman) | 12.7 万 | [编程](#tag-编程) · [效率](#tag-效率) | 让 AI 用原始人风格极简回答，作者称省 75% 输出 token | 省钱立竿见影；可读性差，不适合要交付文档的场合 | 🤔 临时问答、调试 |
| [BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD) | 5.7 万 | [编程](#tag-编程) · [工作流](#tag-工作流) · [团队](#tag-团队) | 多角色 Agent 敏捷开发方法：PM、架构、开发、QA 分工协作 | 比 gstack 更像完整开发流程，角色和阶段更全；但上手/配置更重 | 🤔 想跑整套多角色流程 |

## 三、代码理解与团队

读大仓库、查代码质量，或者让多个角色一起审。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得安装 |
| --- | --- | --- | --- | --- | --- |
| [graphify](https://github.com/graphify-labs/graphify) | 16.2 万 | [编程](#tag-编程) · [代码理解](#tag-代码理解) | 把代码库、Markdown、PDF、截图变成可查询的知识图谱 | 比单纯 grep、向量检索更看关系；但要建图，大仓库首次索引吃时间 | ✅ 理解大项目 |
| [gstack](https://github.com/garrytan/gstack) | 14.5 万 | [编程](#tag-编程) · [团队](#tag-团队) | 把 Claude Code 变成虚拟开发团队：YC 合伙人、CEO、架构师、设计、测试角色 | 比单 Agent 会挑刺、能拆视角；角色对话更长更费 token | 🤔 做评审、立项 |
| [claude-code-game-studios](https://github.com/donchitos/claude-code-game-studios) | 4.4 万 | [编程](#tag-编程) · [团队](#tag-团队) · [游戏](#tag-游戏) | 给 Claude Code 装一套游戏工作室：40+ 角色、70+ 技能，覆盖策划到发布 | 垂直领域分工细；不碰 Godot、Unity 就用不上 | 🤔 做游戏原型 |
| [react-doctor](https://github.com/millionco/react-doctor) | 1.5 万 | [编程](#tag-编程) · [代码质量](#tag-代码质量) · [前端](#tag-前端) | 专门扫 React 项目的状态、性能、架构和安全问题 | 比通用 lint 更懂 React 坏味道；只管 React 生态 | ✅ React 项目加一道 |

## 四、记忆与上下文

Agent 的另一件事是记不住：这几个工具都在解决跨会话、跨项目的上下文。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得安装 |
| --- | --- | --- | --- | --- | --- |
| [claude-mem](https://github.com/thedotmack/claude-mem) | 12.3 万 | [编程](#tag-编程) · [记忆](#tag-记忆) | 给 Claude Code 等 Agent 装持久记忆：自动记录会话，压缩后注入后续会话 | 比手写 CLAUDE.md 自动、跨会话；但本地库会存工作内容，敏感代码要注意 | ✅ 长期用 Claude Code |
| [code-review-graph](https://github.com/tirth8205/code-review-graph) | 3.3 万 | [编程](#tag-编程) · [记忆](#tag-记忆) · [代码理解](#tag-代码理解) | 本地优先的代码智能图谱，用 Tree-sitter 解析函数、调用和测试关系，给 MCP/CLI 用 | 比全库塞上下文省 token、少读文件；但索引要维护，语言支持看 Tree-sitter | ✅ 大仓库/代码评审 |
| [tencentdb-agent-memory](https://github.com/tencentcloud/tencentdb-agent-memory) | 3.2 万 | [团队](#tag-团队) · [记忆](#tag-记忆) | 腾讯云开源的团队级 Agent 记忆：把对话、文档、代码整理成可共享的团队记忆 | 比个人向记忆工具多权限和团队共享；但部署和接入更重 | 🤔 团队知识沉淀 |
| [agentmemory](https://github.com/rohitg00/agentmemory) | 3.1 万 | [编程](#tag-编程) · [记忆](#tag-记忆) | 给 AI 编程助手做跨会话记忆服务，把操作行为压缩成可检索的记忆 | 比 claude-mem 更像独立记忆服务；但生态新，接多少工具得自己试 | 🤔 想要可检索记忆库 |

## 五、前端与 UI 设计

专治 AI 生成的页面千篇一律、紫蓝渐变、卡片套卡片。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得安装 |
| --- | --- | --- | --- | --- | --- |
| [impeccable](https://github.com/pbakaus/impeccable) | 12.8 万 | [设计](#tag-设计) · [前端](#tag-前端) | 在官方 frontend-design 上加强的设计技能，补审美和排版细节 | 比默认提示更懂层级和留白；但审美仍要人看 | ✅ 做前端页面 |
| [open-design](https://github.com/nexu-io/open-design) | 11.3 万 | [设计](#tag-设计) · [前端](#tag-前端) | Claude Design 的开源替代，可本地跑，也能接多个 AI 编程 CLI 当设计引擎 | 不用订阅、能自托管；生态新，复杂设计还比不上专业工具 | 🤔 不想订 Claude Design |
| [hallmark](https://github.com/nutlope/hallmark) | 7.1 万 | [设计](#tag-设计) · [前端](#tag-前端) | 20 个主题、57 条检查规则的网页设计技能 | 比 impeccable 更像检查清单，自由少一点；适合批量出页 | ✅ 想把页面做像样 |
| [modern-web-guidance](https://github.com/googlechrome/modern-web-guidance) | 3.1 万 | [前端](#tag-前端) · [官方](#tag-官方) · [代码质量](#tag-代码质量) | Chrome、Edge、Firefox 和 MDN 共同维护的现代 Web 写法指南 | 最权威的兼容性和降级建议；不教设计，只管写对 | ✅ 写现代前端 |

## 六、文档、演示与图表

把内容变成能打印、能讲、能看懂的东西。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得安装 |
| --- | --- | --- | --- | --- | --- |
| [archify](https://github.com/tt-a1i/archify) | 11.2 万 | [文档](#tag-文档) · [图表](#tag-图表) · [代码理解](#tag-代码理解) | 读代码或描述生成可交互架构图，支持上下游追溯和版本对比 | 比手画、单次出图更可查；需要代码或清晰描述 | ✅ 写技术文档 |
| [ppt-master](https://github.com/hugohe3/ppt-master) | 8.5 万 | [文档](#tag-文档) · [演示](#tag-演示) · [效率](#tag-效率) | 把 PDF、Word、URL、Markdown 转成可编辑的 PPT，支持调整文字和版式 | 比 dashi-ppt 更偏交付 .pptx；但复杂母版和动画还得人工修 | ✅ 文档快速转 PPT |
| [diagram-design](https://github.com/cathrynlavery/diagram-design) | 8.3 万 | [文档](#tag-文档) · [图表](#tag-图表) · [设计](#tag-设计) | 45 种图表，生成浏览器可打开的 HTML+SVG，还能提取品牌配色 | 类型多、能改；复杂交互和大数据图不如专业工具 | ✅ 需要好看的图 |
| [figures4papers](https://github.com/chenliu-1996/figures4papers) | 1.3 万 | [文档](#tag-文档) · [图表](#tag-图表) · [研究](#tag-研究) | 论文配图 Python 脚本加 Skills：柱状图、分解图、趋势图 | 比通用绘图技能更学术；样式偏固定，要自己改脚本 | ✅ 写论文 |
| [kami](https://github.com/tw93/kami) | 1.3 万 | [文档](#tag-文档) · [排版](#tag-排版) | 让 AI 输出能打印的文档排版：一页纸、简历、幻灯片、作品集 10 套模板 | 比默认 Markdown 好看得多；要装 PDF 和浏览器工具链 | ✅ 做交付文档 |
| [dashi-ppt-skill](https://github.com/chuspeeism/dashi-ppt-skill) | 1.2 万 | [文档](#tag-文档) · [演示](#tag-演示) | 丢文档给 Agent，生成可编辑的网页 PPT 并导出 PPTX | 比先生成图片再塞进 PPT 好改；复杂动画和母版弱 | ✅ 快速出初稿 |

## 七、视频与动画

用代码、HTML 或一句描述，把视频流程自动化。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得安装 |
| --- | --- | --- | --- | --- | --- |
| [hyperframes](https://github.com/heygen-com/hyperframes) | 11.0 万 | [视频](#tag-视频) · [动画](#tag-动画) | 用 HTML 和 JS 做视频，带 GSAP、Lottie、Three.js，可直接给 Claude Code 用 | 比模板可控、能代码化；要懂点前端，渲染吃机器 | ✅ 用代码做视频 |
| [openmontage](https://github.com/openmontageinc/openmontage) | 8.9 万 | [视频](#tag-视频) · [动画](#tag-动画) | 自然语言驱动的视频工作室：调研、脚本、素材、剪辑、合成 12 条流程 | 比单点视频技能全；流程重、依赖外部模型和素材 | 🤔 做完整短片 |
| [video-shotcraft](https://github.com/vincentwei1021/video-shotcraft) | 2.8 万 | [视频](#tag-视频) · [动画](#tag-动画) | 拿产品真实截图，用 Remotion 生成可编辑的产品宣传片 | 比实拍、套模板快；场景偏 SaaS 产品介绍 | ✅ 做产品宣传片 |
| [claude-video](https://github.com/bradautomates/claude-video) | 2.4 万 | [视频](#tag-视频) · [理解](#tag-理解) | 让 AI 看懂视频：抽帧、字幕、Whisper 转录，定位录屏里的问题 | 比只看字幕多了画面；长视频抽帧费 token | ✅ 排查录屏、拆竞品 |
| [remotion-dev/skills](https://github.com/remotion-dev/skills) | 9.6k | [视频](#tag-视频) · [官方](#tag-官方) · [动画](#tag-动画) | Remotion 官方最佳实践技能，覆盖项目结构和动画写法 | 最懂 Remotion API；不用 Remotion 就没必要装 | ✅ 用 Remotion 才装 |
| [srt-whiteboard-animation](https://github.com/geeklee/srt-whiteboard-animation) | 6.2k | [视频](#tag-视频) · [动画](#tag-动画) | 把 SRT 字幕转成白板手绘动画：按字幕拆场景、生成线稿并逐段上色 | 比剪辑软件快、适合讲解视频；但素材和渲染都吃机器 | 🤔 做手绘讲解 |

## 八、配图与视觉生成

给文章、PPT 和科普内容配图，不想再用千篇一律的 AI 图。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得安装 |
| --- | --- | --- | --- | --- | --- |
| [huashu-design](https://github.com/alchaincyf/huashu-design) | 3.2 万 | [设计](#tag-设计) · [配图](#tag-配图) · [演示](#tag-演示) | 一句话出高保真原型、幻灯片、信息图和动画，导出 MP4、GIF、PPTX | 交付格式多；审美和复杂交互要人调 | ✅ 一个人做设计 |
| [anatomy](https://github.com/wheresryan22/anatomy) | 3.2 万 | [配图](#tag-配图) · [图表](#tag-图表) · [动画](#tag-动画) | 把技术概念画成会动的机械插画，支持 SVG、WebGL 和 3D | 比普通配图更有解释力；制作重，适合重点概念 | 🤔 做科普、讲解 |
| [baoyu-skills](https://github.com/JimLiu/baoyu-skills) | 2.8 万 | [配图](#tag-配图) · [文档](#tag-文档) · [合集](#tag-合集) | 一套内容创作技能：文章配图、封面、信息图、Markdown 排版等 | 从写到出图一条龙，本博客就在用；但部分技能依赖图像模型和字体 | ✅ 写公众号、博客 |
| [ian-xiaohei-illustrations](https://github.com/helloianneo/ian-xiaohei-illustrations) | 1.4 万 | [配图](#tag-配图) · [中文](#tag-中文) | 给中文文章生成白底手绘 16:9 配图，提炼判断和流程 | 比通用 AI 绘图更贴文章内容；画风固定 | ✅ 公众号、博客配图 |
| [handraw-style](https://github.com/yang0/handraw-style) | 8.9k | [配图](#tag-配图) · [提示词](#tag-提示词) | 278 种手绘风格、120 种排版、30 种主题色，生成中英双语提示词 | 选择多、能出图；只给提示词，最终画质看模型 | 🤔 找画风 |

## 九、写作、学习与研究

润色、压字数、做学术研究，或者把一本书变成技能。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得安装 |
| --- | --- | --- | --- | --- | --- |
| [i-have-adhd](https://github.com/ayghri/i-have-adhd) | 6.7 万 | [写作](#tag-写作) · [效率](#tag-效率) | 10 条输出规则，让 AI 直接说重点、少铺垫 | 比让你自己写 prompt 简单；适合聊天，不适合正式文档 | ✅ 想要短回答 |
| [academic-research-skills](https://github.com/imbad0202/academic-research-skills) | 6.1 万 | [研究](#tag-研究) · [写作](#tag-写作) | 学术研究技能包：查文献、验引用、核数据、校准写作风格 | 比通用搜索更严谨；不替你提问题，也不保证文献全 | ✅ 写论文、综述 |
| [book-to-skill](https://github.com/virgiliojr94/book-to-skill) | 4.1 万 | [学习](#tag-学习) · [工作流](#tag-工作流) | 把技术书和文档转成 SKILL.md、分章文件、术语表和速查表 | 比整本书塞上下文省 20–50 倍 token；需要好的电子书源 | ✅ 想系统学一本书 |
| [stop-slop](https://github.com/hardikpandya/stop-slop) | 2.0 万 | [写作](#tag-写作) · [去 AI 味](#tag-去-ai-味) | 专门去掉 AI 味的写作技能，列了一堆要避开的句式 | 比通用润色更有针对性；只做减法，内容还得自己有 | ✅ 发文章前过一遍 |
| [asd-ste100-skill](https://github.com/danyuchn/asd-ste100-skill) | 7.5k | [写作](#tag-写作) · [规范](#tag-规范) | 用航空业的简化技术英语规范，把指令改得不易误读 | 比普通改写更严格，适合写给 Agent 的指令；读起来生硬 | 🤔 写 Agent 提示词 |

## 十、办公与行业专用

文档、CAD、SEO、地理定位这些具体行当的 skill。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得安装 |
| --- | --- | --- | --- | --- | --- |
| [officecli](https://github.com/iofficeai/officecli) | 3.4 万 | [办公](#tag-办公) · [文档](#tag-文档) · [CLI](#tag-cli) | 不装 Office，命令行直接创建和修改 Word、Excel、PPT | 比让模型生成 Python 脚本省事；复杂样式和宏支持有限 | ✅ 批量处理文档 |
| [text-to-cad](https://github.com/earthtojake/text-to-cad) | 2.9 万 | [办公](#tag-办公) · [3D](#tag-3d) | 自然语言或图片生成 CAD 模型，导出 STEP、STL、3MF、GLB | 比手动建模快；复杂工程件的精度和可制造性要检查 | 🤔 做简单结构、概念 |
| [geo-seo-claude](https://github.com/zubair-trabzada/geo-seo-claude) | 1.2 万 | [办公](#tag-办公) · [营销](#tag-营销) | 11 个 skills 加 5 个子智能体，做 GEO 和 SEO 的评分、分析、测试 | 比传统 SEO 工具更针对 AI 搜索；效果依赖模型和站点数据 | 🤔 做内容站 |
| [geo-sleuth](https://github.com/oldcircle/geo-sleuth) | 8.7k | [办公](#tag-办公) · [图像](#tag-图像) | 看照片里的山脊、桥、阴影推断拍摄地点，输出坐标和证据 | 比人肉搜图快；准确率看画面线索，别当唯一证据 | ⚠️ 只做线索 |

## 十一、管理与中文合集

skill 装多了要管，以及先看中文介绍的地方。

| 项目 | Star | 标签 | 干啥的 | 对比竞品（优势 / 缺点） | 值得安装 |
| --- | --- | --- | --- | --- | --- |
| [cc-switch](https://github.com/farion1231/cc-switch) | 16.2 万 | [管理](#tag-管理) · [工具](#tag-工具) · [CLI](#tag-cli) | 一键切换 Claude Code、Codex、Gemini CLI 的 API 渠道，也顺带管 skills | 比手动改环境变量省事；主打渠道切换，skill 管理只是附加 | ✅ 多家中转、官方混用 |
| [skills-manager](https://github.com/xingkongliang/skills-manager) | 8.2k | [管理](#tag-管理) · [工具](#tag-工具) | 跨平台桌面工具，把散在各处的 skill 收进本地仓库，同步到 50+ 工具 | 比手动拷贝、软链接好管理；要装桌面端，团队协作弱 | ✅ skill 装得多的人 |
| [awesome-skills-zh](https://github.com/yzfly/awesome-skills-zh) | 79 | [合集](#tag-合集) · [中文](#tag-中文) | 中文精选的 Claude、Agent、LLM Skills 资源列表 | 中文说明友好；Star 少、更新靠作者，不如大列表全 | 🤔 想先看中文 |

## 十二、先装哪几个

53 个不用全装，按你每天在干嘛挑：

- **所有人都先装**：karpathy-skills（轻、管住乱写）、再装 `npx skills`（以后装别的都靠它）
- **写前端**：impeccable + hallmark（去 AI 味） + modern-web-guidance（写对）
- **写后端/全栈**：superpowers + mattpocock/skills + ponytail（防过度设计）
- **做文档和视频**：kami（排版）+ hyperframes（用 HTML 做视频）
- **做内容**：ian-xiaohei-illustrations（中文配图）+ stop-slop（去 AI 味）

装之前记住三件事：先读 `SKILL.md` 看它要什么权限、会不会把代码/文档传到外部；别一次装几十个，上下文和排查都变难；skill 只是「说明书 + 脚本」，真正干活还是模型，别把它当插件黑盒。

## 十三、最后交代几句

- 合集类仓库（尤其 1000+ 项目的大列表）里质量参差，Star 高只说明关注的人多，不代表每个 skill 都值得装。
- 同一用途的 skill 有时能叠加，有时会互相打架；先一个、跑顺了再加第二个。
- 有的 skill 依赖别的工具（yt-dlp、FFmpeg、Office、CAD 软件），表里说的「值得装」是方向，具体先看仓库 README 的前置条件。

参考：Anthropic Agent Skills 文档和 [anthropics/skills](https://github.com/anthropics/skills)、[agentskills.io](https://agentskills.io/)、[skills.sh](https://skills.sh/)、[VoltAgent/awesome-agent-skills](https://github.com/VoltAgent/awesome-agent-skills)、[ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills)。Star 数是 2026-12-18 抓取。
