---
title: "Codex CLI 学习笔记：从命令速查到 Agent 工程工作流"
date: "2026-12-04"
description: "系统整理 Codex CLI 的斜杠命令、Shell 命令与启动参数，结合项目规划、权限控制、上下文治理、代码审查和自动化执行，建立可复用的 AI Agent 开发流程。"
tags: ["Codex", "AI Agent", "CLI", "开发工具", "自动化"]
published: true
lang: zh-CN
category: "dev-tools"
layout: note
---

[[toc]]

使用 Codex 开发软件，不能只关注模型能力。真正影响开发效率和交付质量的，还有权限边界、任务规划、上下文管理、代码审查以及自动化验证。

这篇笔记把 Codex 的命令分成两套体系：在系统终端执行的 **Shell 命令**，以及进入 Codex 后使用的 **斜杠命令（Slash Commands）**。先理解它们的作用，再根据实际工作场景组合使用，不需要一次记住所有命令。

> 整理日期：2026-12-04。命令清单来自《Codex命令_2026-12-04.xmind》；下文的工作流和练习属于学习建议。不同版本、平台、账户、模型及功能开关可能提供不同命令。本文不是对某一安装版本的完整实测记录。

## 一、先区分两种命令

| 类型 | 执行位置 | 示例 |
| :---: | :---: | :---: |
| Shell 命令 | Ubuntu、WSL、PowerShell 等系统终端 | `codex --version`、`codex resume --last` |
| 斜杠命令 | Codex 交互界面 | `/model`、`/plan`、`/review` |
| 启动参数 | 跟在 `codex` 或相关子命令之后 | `-C`、`-m`、`-s`、`-a` |

先确认本机版本和支持范围：

```bash
codex --version
codex --help
codex features list
```

进入交互模式：

```bash
codex
```

输入 `/` 查看当前版本实际提供的命令。若本文命令不存在，不应直接修改实验功能开关或降低安全权限；先核对版本、官方文档和本地帮助。

---

## 二、会话内斜杠命令

下面保留原思维导图的九大分类，方便日常查阅。涉及可选能力的命令仅在本机支持时使用。

### 1. 模型与推理

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `/model` | 切换模型与推理强度。Low：简单命令、文档修改；Medium：常规功能开发；High：复杂 Bug、代码重构；XHigh：复杂架构或审计（模型支持时）；/model --reasoning=high：调整推理强度（如支持） |
| `/presets` | 保存和调用可复用提示词或斜杠命令（依版本或功能可用性） |
| `/fast` | 切换模型提供的 Fast 服务等级（仅支持的模型）；不等同于降低推理强度 |
| `/daybreak` | 仅符合资格的账户和模型可使用（依版本或功能可用性） |

推理强度是按任务复杂度选择的，不是越高越好。简单修改可先用 Low 或 Medium，复杂重构与审计再考虑 High 或 XHigh（以模型实际支持项为准）。Fast 模式与推理强度不是同一个维度。

### 2. 权限与安全

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `/permissions` | 配置权限与审批。Read Only：项目分析、代码审计；Auto：常规开发；按实际沙箱及审批策略执行；Full Access（如提供）：高风险，仅在可信隔离环境使用 |
| `/approve` | 自动审查启用时，允许最近被拒操作重试一次（依版本或功能可用性） |
| `/experimental` | 管理实验性功能 |
| `/setup-default-sandbox` | Windows 专用：按提示设置提升权限的沙箱 |

### 3. 会话管理

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `/new` | 创建新会话 |
| `/resume` | 恢复历史会话 |
| `/fork` | 复制会话历史并创建新会话；会话分支不一定隔离代码；需要时选择工作树 |
| `/worktree` | 新建或继续会话于独立 Git 工作树；需要本地 Git 仓库及空闲会话（依版本或功能可用性） |
| `/rename` | 重命名当前会话 |
| `/archive` | 归档当前会话、保留记录 |
| `/delete` | 永久删除会话及相关子会话（依版本或功能可用性） |
| `/clear` | 清空终端显示并创建新会话 |
| `/side` | 临时侧边讨论；不打断主会话；别名：/btw（依版本或功能可用性） |
| `/app` | 在 macOS / Windows 桌面应用继续当前会话（依版本或功能可用性） |

`/fork` 隔离的是会话历史，`/worktree` 隔离的是代码工作目录。多个 Agent 并行修改同一仓库时，应优先考虑独立工作树和分支，并在合并前运行回归测试。

### 4. 上下文与记忆

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `/compact` | 压缩会话历史以释放上下文空间；不等同于缓存优化；勿为追求缓存命中率频繁压缩 |
| `/memories` | 管理记忆注入与生成（功能可用时）（依版本或功能可用性） |
| `/init` | 生成当前目录的 AGENTS.md 指令文件骨架 |
| `/mention` | 引用指定文件 |
| `/recap` | 生成会话摘要，不压缩上下文（依版本或功能可用性） |
| `/export` | 将完整会话导出为 Markdown；/export session.md：直接保存文件（依版本或功能可用性） |
| `/copy` | 复制回答或代码 |

`/compact` 用于上下文压缩，`/recap` 用于了解当前进度。不要将上下文压缩当作缓存命中率优化手段：压缩可能改变后续请求的前缀结构。实际效果应通过本地用量数据验证。

### 5. 任务规划与执行

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `/plan` | 进入规划模式，可附带任务说明；/plan 分析项目并制定方案，暂不修改源码 |
| `/goal` | 设定持续任务目标；/goal `<目标>`：设置；/goal：查看；/goal edit：修改；/goal pause：暂停；/goal resume：恢复；/goal clear：移除目标（依版本或功能可用性） |
| `/agents` | 浏览连接服务器上的会话与 Agent（依版本或功能可用性） |
| `/subagents` | 切换当前会话的子 Agent 线程（依版本或功能可用性） |

先使用 `/plan` 明确实施步骤，再在人工审核后使用 `/goal`（如果支持）持续执行。目标模式不能替代测试和验收。

### 6. Agent 能力扩展

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `/skills` | 浏览并使用skills |
| `/hooks` | 查看、信任或禁用适用的生命周期钩子 |
| `/mcp` | 查看 MCP 工具及连接状态；/mcp verbose：查看详情；/mcp login `<name>`：支持的服务登录 |
| `/plugins` | 浏览和管理插件 |
| `/import` | 导入其他Agent的受支持配置与记录（依版本或功能可用性） |
| `/ide` | 引入IDE上下文 |
| `/apps` | 浏览应用连接并将应用加入提示词（依版本或功能可用性） |

### 7. 审计与诊断

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `/review` | 审查工作树变更，识别问题 |
| `/diff` | 查看 Git 差异，包括未跟踪文件 |
| `/status` | 查看模型、权限、可写目录及上下文状态 |
| `/usage` | 查看用量信息；实际统计范围与数据口径以本机界面为准。支持时可使用 `/usage daily`、`/usage weekly`、`/usage cumulative`。（依版本或功能可用性） |
| `/warnings` | 查看警告和诊断信息（依版本或功能可用性） |
| `/feedback` | 反馈问题或导出诊断包 |
| `/debug-config` | 检查配置层级、优先级和策略来源（依版本或功能可用性） |

### 8. 终端界面

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `/statusline` | 配置底部状态栏并保存设置；建议：模型、上下文、额度、Git、Token、会话 |
| `/config` | 管理codex偏好设置 |
| `/keymap` | 自定义快捷键 |
| `/tui` | 选择下次启动时的滚动或全屏界面；重启后生效（依版本或功能可用性） |
| `/raw` | 切换原始滚动输出模式（依版本或功能可用性） |
| `/theme` | 修改语法高亮主题 |
| `/vim` | 切换vim输入模式 |
| `/voice` | 启动或停止语音交互（构建支持时）（依版本或功能可用性） |
| `/pets` | 选择或隐藏终端宠物；别名：/pet（依版本或功能可用性） |
| `/title` | 配置终端标题栏显示字段（依版本或功能可用性） |

### 9. 系统与进程

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `/cd` | 切换空闲主会话的工作目录；/cd `<路径>`；/cd：主目录（依版本或功能可用性） |
| `/pwd` | 查看当前工作目录；别名：/cwd |
| `/ps` | 查看后台终端及运行状态 |
| `/stop` | 停止当前会话启动的后台终端；别名：/clean（源码核验，依版本）；不等于退出 Codex 或停止所有系统服务 |
| `/daemon` | 管理本地后台服务器（依版本或功能可用性） |
| `/rc` | 管理本地后台服务器远程控制（源码核验，依版本）；别名：/remote（依版本或功能可用性） |
| `/exit` | 退出 Codex；别名：/quit |
| `/logout` | 退出账户登录 |

---

## 三、Shell 命令与启动参数

这些命令在系统终端运行，而不是输入 Codex 对话框。表中组合写法（如 login / logout）表示多个独立子命令，不是可直接复制执行的字面语法。

### 1. 启动与升级

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `codex` | 启动交互界面 |
| `codex --version` | 查看本机版本 |
| `codex --help` | 查看本机命令及参数 |
| `codex update` | 检查并安装更新（发行版支持自更新时）（依版本或功能可用性） |
| `codex completion fish` | 生成 Fish 补全脚本 |
| `codex doctor` | 诊断安装、配置、认证、Git 和运行环境（依版本或功能可用性） |

### 2. 登录与会话

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `codex login` | 登录账户 |
| `codex login --device-auth` | 设备码登录；适合无 GUI 的 Linux |
| `codex login status` | 检查认证状态 |
| `codex logout` | 清除保存的认证信息 |
| `codex resume` | 选择历史会话 |
| `codex resume --last` | 继续最近会话 |
| `codex fork` | 复制已有会话 |
| `codex archive / unarchive` | 归档或恢复指定会话（依版本或功能可用性） |
| `codex delete` | 永久删除指定会话；谨慎使用（依版本或功能可用性） |

### 3. 非交互与自动化

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `codex exec "任务"` | 非交互执行；别名 codex e |
| `codex exec --json "任务"` | JSONL 事件流，适合 CI/CD |
| `codex exec --output-last-message result.md "任务"` | 保存最终消息 |
| `codex exec resume --last "后续任务"` | 继续最近的会话 |
| `codex exec --worktree "任务"` | 创建独立工作树（需本地支持）（依版本或功能可用性） |
| `codex review` | 非交互代码审查 |
| `codex queue` | 向指定现有会话排队发送文本（依版本或功能可用性） |

### 4. 扩展与配置

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `codex mcp list` | 列出已配置 MCP 服务器 |
| `codex mcp get <name>` | 查看指定服务器 |
| `codex mcp add <name> -- <command>` | 添加 stdio MCP |
| `codex mcp add <name> --url <url>` | 添加 HTTP MCP |
| `codex mcp login / logout <name>` | 管理 OAuth 认证 |
| `codex mcp remove <name>` | 移除服务器配置 |
| `codex plugin` | 管理插件；子命令见 --help（依版本或功能可用性） |
| `codex plugin marketplace` | 管理插件市场（依版本或功能可用性） |
| `codex features list` | 查看功能开关 |
| `codex agents` | 打开 Agent 管理中心（依版本或功能可用性） |

### 5. 常用启动参数

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `codex -C <目录>` | 指定工作目录 |
| `codex -m <模型>` | 选择模型 |
| `codex -c key=value` | 临时覆盖配置 |
| `codex -p <配置名>` | 选择配置 Profile |
| `codex -s read-only` | 只读沙箱 |
| `codex -s workspace-write` | 允许工作区写入 |
| `codex -a on-request` | 按需请求审批 |
| `codex --add-dir <目录>` | 增加可写目录；优先于解除沙箱 |
| `高风险参数（不作为执行示例）` | `--dangerously-bypass-approvals-and-sandbox`：绕过审批和沙箱，不建议日常使用。 |

### 6. 高级与实验功能

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `codex app` | macOS / Windows 桌面应用（依版本或功能可用性） |
| `codex apply` | 应用云端任务差异；别名 codex a（依版本或功能可用性） |
| `codex cloud` | 云端任务（实验性）（依版本或功能可用性） |
| `codex app-server` | 应用服务器开发与调试（实验性）（依版本或功能可用性） |
| `codex remote-control` | 远程控制（实验性）（依版本或功能可用性） |
| `codex execpolicy check` | 评估命令规则（实验性）（依版本或功能可用性） |
| `codex sandbox` | 沙箱内执行命令 |
| `codex debug models / prompt-input` | 模型目录或提示输入诊断（实验性）（依版本或功能可用性） |

### 7. 本机核验与参考

| 命令 | 用途与注意事项 |
| :---: | :---: |
| `codex --version` | 用于本机能力核验。 |
| `codex --help` | 用于本机能力核验。 |
| `codex features list` | 用于本机能力核验。 |

---

## 四、将命令组合成实际开发工作流

### 1. 项目接手与只读审计

在系统终端进入项目目录，以只读沙箱启动 Codex：

```bash
codex -s read-only -a on-request
```

进入 Codex 后依次检查：

```text
/status
/permissions
```

再提交需求，例如：

> 阅读项目现有 AGENTS.md、README、目录结构及测试配置，分析当前架构和风险，不修改任何文件。输出代码库地图、关键模块、验证命令及待确认事项。

只读沙箱并不代表批准提升权限后仍然绝对只读。审计期间不要批准非必要的写入或越界操作。

### 2. 从需求到计划

```text
/plan 分析当前项目的功能需求，制定最小变更方案，暂不修改源码。
```

人工审核计划时，重点检查目标、范围、依赖、风险、验收标准、回滚方案。没有明确验证方法的计划，不宜直接进入实施阶段。

### 3. 分阶段实施

在确认计划后，使用允许工作区写入的权限模式开展开发。若支持持续目标功能，可以使用：

```text
/goal 完成已审核的当前阶段任务，运行项目已有回归测试，输出修改摘要、测试结果和剩余风险。
```

每个阶段保留独立、可验证的成果。不要为了满足目标而删除测试、降低检查标准或扩大修改范围。

### 4. 代码审查与交付

```text
/diff
/review
/status
```

`/diff` 用于检查实际变更，`/review` 用于发现潜在问题，`/status` 用于确认会话状态。最终仍应执行项目的测试、类型检查、构建和必要的人工验收。

更完整的验证体系可以参考站内笔记：[CI/CD 在 AI Agent 上的核心作用：从自动部署到自动验收](/posts/cicd-aiagent-workflow)。

### 5. 长会话交接与恢复

会话较长时先检查 `/status`，必要时使用 `/recap` 或 `/compact`（两者目的不同）。需要保留任务记录时使用 `/export`，重新进入项目后可以执行：

```bash
codex resume --last
```

如果要探索替代方案，使用 `/fork`；如果要并行修改源码，则考虑独立 Git 工作树。重要决策和验收证据仍应写入项目文件，而不是只留在对话历史中。

### 6. 非交互式执行与自动化

`codex exec` 适合脚本化任务，例如只读代码审计：

```bash
codex exec -s read-only --json "审查当前项目的结构与测试覆盖，不修改文件，输出风险清单。"
```

若要保存最终回答，先确认本机支持相应参数：

```bash
codex exec --help
```

自动化需要明确工作目录、权限、认证方式、超时、退出状态和产物位置。JSONL 事件流可以作为日志或后续处理输入，但 Agent 输出本身不等同于测试通过的证据。

---

## 五、Agent 能力扩展与治理

| 机制 | 主要职责 |
| :---: | :---: |
| `AGENTS.md` | 项目规则、边界和验收约束 |
| Skills | 可复用的专业任务流程 |
| Hooks | 在特定生命周期事件触发操作 |
| MCP | 连接外部工具、服务和资源 |
| Plugins | 封装与分发扩展能力 |
| Memories | 使用历史经验辅助后续任务 |
| Presets | 复用提示词或常用交互操作 |
| Git、CI/CD | 变更追踪、回归验证与交付门禁 |

这些机制不应承担同一职责。稳定的项目规则放在 `AGENTS.md`，重复执行的工作流程逐步沉淀为 Skills，自动校验交给适当的 Hooks 或 CI。引入 MCP 与插件前先确认来源、权限和数据访问范围。

## 六、学习顺序与自测

| 阶段 | 优先学习 | 验收任务 |
| :---: | :---: | :---: |
| 基础控制 | `/model`、`/permissions`、`/status`、`/statusline` | 能确认模型、权限、工作目录和上下文状态 |
| 工程闭环 | `/init`、`/plan`、`/review`、`/diff` | 能在测试项目完成一次规划、修改、审查和测试 |
| 上下文管理 | `/compact`、`/recap`、`/resume`、`/export` | 能恢复会话并解释摘要与压缩的区别 |
| 能力扩展 | `/skills`、`/hooks`、`/mcp`、`/debug-config` | 能识别规则、工具和触发机制的不同职责 |
| 进阶自动化 | `/goal`、`/fork`、`/worktree`、`codex exec` | 能隔离实验任务，并生成可追踪的审计输出 |

不必为了学习命令而启用所有实验功能。在临时 Git 仓库验证基本能力即可，尤其不要在生产仓库尝试删除会话、绕过沙箱或未经审查的钩子。

## 七、总结

Codex 命令的价值不只是提高操作速度，而是把 AI Agent 的行为变成一个可控制、可追踪、可验证的工程过程。优先掌握权限管理、任务规划、代码审查与上下文治理，再逐步扩展到多 Agent 和自动化。

推荐的工作闭环：需求明确 → 只读分析 → 方案审核 → 分阶段实施 → 回归测试 → 代码审查 → 人工验收 → 归档交接。

## 八、参考资料

- [Codex 官方开发者命令文档](https://learn.chatgpt.com/docs/developer-commands?surface=cli)
- [Codex CLI 参数参考](https://learn.chatgpt.com/docs/cli/reference)
- [Codex 官方 GitHub 仓库](https://github.com/openai/codex)
- [斜杠命令实现源码](https://github.com/openai/codex/blob/main/codex-rs/tui/src/slash_command.rs)

命令可能随版本变化。以本机 `codex --help`、交互命令菜单与对应版本官方文档为准。
