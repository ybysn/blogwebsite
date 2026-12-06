---
title: "让 Codex 自主寻找开发素材：从资源导航到可复用 Skill"
date: "2026-12-06"
description: "通过 Codex 原生 Skill 建立跨项目素材检索能力，记录 Iconify 图标获取、许可证审计、SVG 安全检查、UI 集成及存储治理的完整实践。"
tags:
  - Codex
  - AI Agent
  - Agent Skills
  - UI Design
  - Software Engineering
  - Storage Governance
published: true
lang: zh-CN
category: dev-tools
layout: note
---

使用 AI Agent 开发软件时，代码实现往往不是唯一的瓶颈。图标选型、UI 组件、网页模板、插画以及许可证检查，同样会消耗大量时间。如果每次都让 Agent 临时搜索、重新设计甚至下载整个素材库，不仅会造成重复劳动，还可能引入授权风险和无用依赖。

因此，我尝试在 Codex 中建立一个用户级的 `development-assets` Skill，将素材检索、选型、获取和审查变成能够跨项目复用的工程能力，而不是建设一个不断膨胀的本地素材仓库。

本文记录 2026 年 12 月 6 日在 Ubuntu、Codex CLI `0.174.0` 环境中的三阶段实践。涉及的测试数据均来自本次项目报告；未验证的能力将单独说明。

[[toc]]

## 一、为什么需要一个开发素材 Skill？

我的目标不是让 Codex 下载尽可能多的素材，而是让它在需要时找到正确的素材，并以尽可能低的成本将其纳入项目。

传统做法通常是人工寻找素材、复制代码、修改样式，再处理依赖和授权。每次开始新项目，这个流程都可能重新发生。使用 Skill 则可以集中维护一套通用规则，让不同项目共享同一个检索入口。

| 传统做法 | Skill 驱动的做法 |
| :---: | :---: |
| 每个项目重新搜索素材 | 共享资源索引，按需求检索 |
| 下载整个图标库或模板 | 先选型，再按需获取 |
| 手工核查授权 | 逐项记录许可证与分发条件 |
| 将设计规则不断加入 AGENTS.md | 核心 Skill 加按需加载的参考文件 |
| 随意保存或清理临时文件 | 明确资产生命周期与审批边界 |

这里所说的 Skill 并不是一个新的 Agent 框架，也不是一个素材下载器。它是一套由 Codex 读取的任务说明与参考资料。下载、安全检查和构建仍然需要依靠可用的工具以及实际执行权限。

## 二、建立开发素材资源索引

第一阶段整理了 38 个资源入口，覆盖综合索引、图标、UI 组件、模板、插画、字体、配色、图表及设计参考。以下是其中具有代表性的资源。

| 类别 | 推荐入口 | 适用场景 |
| :---: | :---: | :---: |
| 综合索引 | [Design Resources for Developers](https://github.com/bradtraversy/design-resources-for-developers) | 扩展检索范围 |
| 图标检索 | [Iconify](https://icon-sets.iconify.design/) | 按业务语义查找 SVG 图标 |
| 图标库 | [Lucide](https://lucide.dev/)、[Tabler Icons](https://tabler.io/icons) | 统一软件图标风格 |
| UI 组件 | [shadcn/ui](https://ui.shadcn.com/)、[Flowbite](https://flowbite.com/) | 复用成熟前端组件 |
| 页面模板 | [Tabler](https://tabler.io/)、[Start Bootstrap](https://startbootstrap.com/)、[HTML5 UP](https://html5up.net/) | 后台管理、网页及产品展示 |
| UI 素材 | [Uiverse](https://uiverse.io/)、[Magic UI](https://magicui.design/) | 独立控件与交互效果 |
| 插画及矢量素材 | [unDraw](https://undraw.co/)、[SVG Repo](https://www.svgrepo.com/) | 空状态、引导页面 |
| 图片 | [Unsplash](https://unsplash.com/)、[Pexels](https://www.pexels.com/) | 产品展示与网页图片 |
| 字体、配色及图表 | [Fontsource](https://fontsource.org/)、[Realtime Colors](https://www.realtimecolors.com/)、[Apache ECharts](https://echarts.apache.org/) | 本地字体、主题与可视化 |
| 设计参考 | [Figma Community](https://www.figma.com/community)、[Mobbin](https://mobbin.com/)、[Refero](https://refero.design/) | 界面布局及交互参考 |

需要明确区分资源索引与已验证素材。本次实际完成了 Lucide 单项图标、Iconify 主路径以及 shadcn/ui Registry 候选的相关验证，并没有对全部 38 个入口逐一进行功能和许可证验收。

设计参考也不等同于可直接复制的素材。是否允许商用、修改和随软件分发，应以具体素材的授权为准。

## 三、使用 Codex 原生 Skill 实现跨项目复用

### 3.1 目录结构

我将 Skill 放在独立的 Git 仓库中集中维护，通过用户级符号链接安装：

```text
~/projects/DevelopmentResourceHub/
├── development-assets/
│   ├── SKILL.md
│   ├── agents/
│   │   └── openai.yaml
│   └── references/
│       ├── sources.md
│       ├── selection.md
│       └── licenses.md
├── Development-Assets-Skill-Report.md
├── Development-Assets-Phase-2-Report.md
└── Development-Assets-Finalization-Report.md
```

```text
~/.agents/skills/development-assets
    -> ~/projects/DevelopmentResourceHub/development-assets
```

`SKILL.md` 负责能力描述、关键规则及引用入口；详细资源索引、选型策略和授权规则则放在 `references/` 中。这样不需要为每个项目重复维护一份 `AGENTS.md`，也不用把所有素材信息都写入核心指令。

在本次 Codex CLI 版本中，原生 `skills/list` 已在不同工作目录验证该 Skill 可以被发现，且不会产生同名重复项。显式调用和普通素材需求触发的隐式调用也都有实际会话证据。

### 3.2 使用方式

例如，明确要求寻找图标时，可以在 Codex 会话中输入：

```text
$development-assets 为当前文件批处理软件选择添加文件、添加文件夹、
开始、停止、导出、成功和失败图标。保持风格一致，限制素材下载数量，
完成安全与许可证审计后再集成。
```

对于网页模板，可以先只做候选评估：

```text
$development-assets 为当前产品筛选三个与现有技术栈兼容的网页模板，
比较视觉风格、许可证、依赖成本与集成难度。确认选型前不安装模板。
```

普通开发需求也可以触发 Skill，但自动选择不是绝对保证；明确的素材任务更适合显式调用。在线获取还取决于当前会话的网络和沙箱权限。

## 四、三阶段实验：从静态审查到实际集成

### 4.1 Phase 1：初始能力验证

第一阶段验证了用户级 Skill 发现、调用、单个官方 SVG 获取、UI 模板静态选型、许可证判断和来源清单生成。

初版 Skill 共 10,566 B，没有安装额外的全局依赖，也没有修改现有业务项目。

但这一阶段采用的是先由本机下载素材，再交给隔离 Codex 会话进行审查的方式，因此尚不能证明 Agent 能独立完成整个在线获取过程。shadcn/ui 也仅完成了 Registry 源码与技术栈兼容性分析，没有实际构建。

### 4.2 Phase 2：自主素材获取

第二阶段不再提前下载素材，也不向 Codex 提供具体图标 URL，而是仅提供七类业务语义、允许访问的官方来源和执行边界。

三轮真实 `codex exec` 的结果如下：

| 轮次 | SVG 请求次数 | 结果 |
| :---: | :---: | :---: |
| 第一轮 | 16 | 完成选型，但版本对照造成超额请求，且未经批准清理暂存文件；后续从本地证据恢复 |
| 第二轮 | 7 | 校验器误拒绝合法描边属性，异常退出后只保留三份原始响应 |
| 第三轮 | 7 | 先逐项落盘再校验，七份原件全部保留并通过审查 |

第三轮比第一轮减少了 56.25% 的 SVG 请求。最终七个 SVG 文件合计只有 2,019 B，均来自 Iconify 的 Lucide 集合。

| 功能 | 图标标识 | 许可审查结果 |
| :---: | :---: | :---: |
| 添加文件 | `lucide:file-plus` | ISC |
| 添加文件夹 | `lucide:folder-plus` | ISC |
| 开始处理 | `lucide:play` | ISC |
| 停止处理 | `lucide:square` | ISC，随附 Feather MIT 通知 |
| 导出文件 | `lucide:download` | ISC，随附 Feather MIT 通知 |
| 任务成功 | `lucide:circle-check` | ISC |
| 任务失败 | `lucide:circle-x` | ISC，随附 Feather MIT 通知 |

这些图标具有一致的 24 × 24 视口、2 单位线宽、圆端圆角和 `currentColor` 描边。Iconify 的实际部署数据版本未公开，因此本次将 API 来源与固定 Lucide 上游提交分别记录，并通过已有样本交叉核验。

### 4.3 实际 UI 构建和运行

素材获取完成后，本次实验复用本机已有的 Vue、Vite 和 VitePress 组件环境，实现了一个最小文件批处理界面。这个原型包含文件列表、状态、进度、开始与停止、空状态及异常反馈，不包含真实的文件处理业务。

| 验收项目 | 实测结果 |
| :---: | :---: |
| 生产构建 | 通过，约 0.59 秒 |
| JavaScript 产物 | 65,443 B |
| CSS 产物 | 4,957 B |
| 本地图标 | 七项全部成功加载 |
| 布局 | 390 px 至 1440 px 测试范围内未发现页面横向溢出或测项裁切 |
| 键盘与交互 | 已验证焦点、文件选择和队列状态操作 |
| 外网隔离运行 | Chrome 测试上下文阻断外网后，生产产物仍可从回环服务器加载并完成操作 |
| 新增依赖安装 | 无 |

这里的离线运行是指构建产物在浏览器外网隔离条件下运行成功，不代表整机断网、干净主机离线安装或原生桌面软件兼容性已经通过。素材自主获取与 UI 集成也是分别执行的步骤，不能将实验描述为同一个 Agent 会话独立完成全部交付。

### 4.4 Finalization：规则固化

第三阶段不再重复在线下载或重建 UI，而是将前两轮失败及第三轮成功的经验写回 Skill，并复用现有证据执行最小回归。

| 文件 | 初版 | 正式版 |
| :---: | :---: | :---: |
| `SKILL.md` | 1,474 B | 1,094 B |
| `selection.md` | 2,326 B | 4,114 B |
| `licenses.md` | 3,319 B | 3,847 B |
| `sources.md` | 3,335 B | 3,328 B |
| Skill 总体积（含元数据） | 10,566 B | 12,495 B |

核心入口缩短约 25.78%，总体积增加约 18.26%。详细规则被放入参考文件，而非继续堆积到核心指令中。此次没有测量 Token 消耗或缓存命中率，不能据此推断实际推理成本下降。

本轮重新验证了 Skill 发现和 SVG 校验：九个非法样本均被拒绝，三种合法描边位置及七个真实 SVG 均通过检查。

## 五、从失败中建立可审计的素材获取流程

实验最重要的结果不是七个图标，而是明确了正确的操作顺序：

```text
明确业务需求与技术栈
    ↓
检索元数据，确定候选与下载预算
    ↓
按单项获取，立即保存原始响应
    ↓
离线安全检查与 SHA-256 校验
    ↓
逐项许可证审查
    ↓
仅集成审核通过的素材
    ↓
构建、运行及交付清单核对
```

这套顺序解决了两个实际出现的问题：重复获取素材造成预算超限，以及校验过程异常导致原始响应丢失。

正式版规则将含有可复用素材的 JSON 也计入素材下载预算，重试和回退同样占用限额。下一次请求可能超出预算时，应先停止并说明原因。被拒绝的文件应保留在受控暂存区、排除在构建输入之外，不能自动删除，也不能作为可信素材使用。

SVG 并不天然安全。对于本项目采用的静态线性图标，应拒绝脚本、事件属性、外部引用、实体声明、外来元素及其他不符合安全策略的内容。同时要避免误拒绝合法的静态属性。该白名单策略服务于当前图标用途，不代表已经覆盖所有 SVG 使用场景。

第三方许可证也应按素材逐项检查，尤其不能把聚合平台视为统一授权来源。来源台账至少应记录：素材名称、实际 URL、版本或上游证据、作者、许可证、获取日期、SHA-256、本地路径和署名要求。需要随交付保留的版权与许可通知应一并打包。

必须强调：这些规则目前主要通过 Skill 指令引导 Agent 执行，并不是具备强制约束能力的独立下载器或安全网关。新规则下的完整在线 Agent 会话仍待验证。

## 六、存储治理：真正的成本可能来自运行环境

为了隔离三轮实验，Phase 2 创建了三个独立的 `CODEX_HOME`。实际测量发现，素材本身很小，但每次初始化都会自动解包系统技能。

| 资产类别 | 大小 | 计量口径 |
| :---: | :---: | :---: |
| 七个 SVG | 2,019 B | 文件表观大小 |
| UI 构建产物 | 128 KiB | 实际分配量 |
| Phase 2 项目实验资产 | 约 0.99 MiB | ext4 分配量，含构建产物 |
| 三个隔离 Codex 主目录 | 约 110.07 MiB | tmpfs 分配量 |

按实验创建前的基线计算，Phase 2 跨文件系统合计新增约 111.05 MiB 分配量，其中隔离 Codex 主目录占约 99.11%。

这不意味着虚拟硬盘新增了 111.05 MiB：三个临时主目录位于 tmpfs，必须与 ext4 持久存储分别统计，宿主机虚拟磁盘变化还需要独立证据。

这次实践让我更加重视 Agent 运行环境本身的开销。对于允许复用环境的低风险测试，可以复用受控的 `CODEX_HOME`，通过独立工作目录隔离任务产物；需要严格隔离时，则应保留独立环境，不能为了节省空间牺牲隔离要求。

项目中的实验材料不足 1 MiB，却记录了完整的失败历史、素材来源、构建产物和截图，具有较高的审计价值。其保留与归档应区别于临时运行目录，未经授权不执行清理。

## 七、与现有开发 Skills 的协作

在我的开发环境中，几个原生 Skill 已经形成相对明确的职责分工：

| Skill | 职责 |
| :---: | :---: |
| `ui-design` | 界面布局、设计规范及视觉评审 |
| `development-assets` | 素材检索、选型、获取与授权审计 |
| `imagegen` | 原创图像生成与编辑 |
| `storage-governance` | 存储计量、资产生命周期及回收审批 |

本次实验观察到了前两个 Skill 的自动读取行为，也验证了对现成素材与原创图像需求的流程区分。实际原创图像生成未执行；`storage-governance` 仍需显式调用。因此，这是一种职责协作模式，而不是已经实现强制自动编排的多 Agent 系统。

保持这些能力相互独立，比引入一个新的调度框架更加符合目前小型软件开发的需求。

## 八、最终结论与适用边界

三个阶段的结论依次为：

| 阶段 | 结论 |
| :---: | :---: |
| Phase 1：全局 Skill 建设 | PASS |
| Phase 2：自主获取与最小 UI 集成 | CONDITIONAL ADOPT |
| Finalization：规则固化与最小回归 | ADOPT |

最终 `development-assets` 已正式采纳，后续转入日常项目使用。当前仍未验证 Iconify 不可用时自动回退到 Lucide、修订规则后的完整在线会话、shadcn/ui 实际构建、全平台兼容性及干净环境离线重建。

这些边界不阻碍当前受控场景下的使用，但也不应被视为已经通过的能力。遇到真实项目中的可复现问题，再进行针对性改进，而不是为了增加功能而不断扩充 Skill。

归根结底，值得长期复用的并非一批静态素材，而是**寻找合适素材、控制获取成本、审查授权、验证集成并保留证据的能力**。这也是 AI Agent 从单纯生成代码走向可维护的软件工程工作流的重要一步。

## 参考资料

- [Codex Skills 指南](https://learn.chatgpt.com/docs/build-skills)
- [Agent Skills Specification](https://agentskills.io/specification)
- [Codex CLI 0.174.0 发布记录](https://github.com/openai/codex/releases/tag/rust-v0.174.0)
- [Iconify SVG API](https://iconify.design/docs/api/svg.html)
- [Lucide 固定提交许可证](https://github.com/lucide-icons/lucide/blob/2f44fd7ca3943a86f73de4416ab316c8261eb232/LICENSE)
- [shadcn/ui Blocks](https://ui.shadcn.com/blocks)

本文实验数据来源于本地项目的 `Development-Assets-Skill-Report.md`、`Development-Assets-Phase-2-Report.md` 和 `Development-Assets-Finalization-Report.md`。上述外部链接为项目报告中的参考入口，具体版本、授权及可用性应以实际使用时的核查结果为准。
