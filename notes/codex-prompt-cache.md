---
title: "Codex CLI 学习笔记：Prompt Cache 原理、缓存命中率与上下文优化"
date: "2026-12-04"
description: "从 Codex Agent Loop 和提示词前缀缓存入手，理解 Cache Hit、KV Cache、Token 成本与上下文窗口的关系，掌握会话管理、AGENTS.md、MCP、Skills、Hooks 的缓存优化方法，并通过 Ubuntu 本地日志建立可量化的审计流程。"
tags: ["Codex", "AI Agent", "Prompt Caching", "Token", "上下文工程", "开发工具"]
published: true
lang: zh-CN
category: "dev-tools"
layout: note
---

[[toc]]

使用 Codex 开发软件时，同一个项目可能经历数十甚至数百次模型推理。即使用户只发送了一句“继续执行”，模型也可能需要处理之前的任务、代码、工具调用结果和项目约束。

如果每次推理都要重新计算这些重复内容，随着开发过程推进，成本与等待时间就会不断增加。Prompt Caching（提示词缓存）正是用于降低这类重复计算开销的机制。

本文从缓存原理出发，进一步讨论怎样组织 Codex 的会话与项目上下文，提高缓存命中率，并通过本地日志验证优化效果。

> 整理日期：2026-12-04。原理部分依据 OpenAI 官方技术文章与 API 文档；工程实践部分属于建议，数值案例均为演示数据，并非本机实测结果。Codex 的具体实现、模型能力、缓存策略和计费规则会随版本与服务变化。

## 一、什么是 Cache Hit？

### 1. 从一次模型推理说起

大语言模型接收的输入并不只有用户刚刚发送的消息。对于编码 Agent，一次请求还可能包含：

- 系统指令、项目规则和环境信息；
- 可用工具定义，例如 MCP 工具及其参数 Schema；
- 历史对话、代码片段和工具执行结果；
- 当前任务及最新反馈。

这些内容经过 Token 化后，由模型处理。在 Transformer 的自回归推理过程中，注意力机制会产生 Key 和 Value 张量。复用符合条件的 KV 状态，可以减少对相同输入前缀的重复计算。

Prompt Cache 可以理解为跨请求复用部分已计算的提示词状态。Cache Hit（缓存命中）表示本次请求成功复用了先前的可用缓存；Cache Miss（缓存未命中）则意味着原本希望复用的部分没有得到复用。

这里需要区分两个概念：一次请求可以命中缓存，同时包含大量新增、需要计算的输入；因此，出现未缓存 Token，并不必然意味着缓存发生故障。

### 2. 缓存不是记忆，也不是答案复用

| 概念 | 作用 |
| :---: | :---: |
| Prompt Cache | 减少相同输入前缀的重复推理计算 |
| KV Cache | 保存模型注意力计算中的 Key、Value 状态 |
| Context Window | 限制一次推理可以容纳的上下文规模 |
| Session History | 保留会话消息及相关事件，以便恢复工作 |
| AGENTS.md / Memories | 提供项目规则或可供后续任务使用的知识 |
| Response Cache | 直接复用某个已有回答，属于另一类缓存设计 |

Prompt Caching 不会使模型获得永久记忆，也不会直接复用上一次生成的回答。缓存命中的内容仍然占用上下文空间，新任务仍然需要模型推理。

参考：[OpenAI Prompt Caching 官方文档][1]。

## 二、Codex 为什么能够利用缓存？

### 1. Agent Loop：一条消息可能触发多次推理

Codex 并非收到一次用户消息就只调用一次模型。一个典型的软件开发任务可能经历以下循环：

```text
用户提出任务
    ↓
模型分析任务
    ↓
调用工具：读取文件、搜索代码
    ↓
将工具结果加入上下文
    ↓
模型分析结果并修改代码
    ↓
调用工具：运行测试
    ↓
模型根据结果决定是否继续
    ↓
最终输出修改摘要与验证结果
```

每轮模型推理都会使用当时需要的上下文。只要已有的输入前缀保持稳定，后续推理就有机会利用缓存。

### 2. 核心机制：精确前缀匹配

缓存匹配的对象是请求开头符合条件的 Token 序列，而不是“意思相同”的文本。

以下用 A、B、C 代表一段已 Token 化的输入，箭头表示继续追加内容：

```text
第一次请求：
[A 系统与工具] [B 项目规则] [C 初始任务]

第二次请求：
[A 系统与工具] [B 项目规则] [C 初始任务] [D 工具结果]
└────────────── 可能复用的前缀 ──────────────┘

第三次请求（继续追加）：
[A 系统与工具] [B 项目规则] [C 初始任务] [D 工具结果] [E 后续任务]
└────────────────── 可能复用的前缀 ──────────────────┘

第四次请求（较早的内容发生变化）：
[A 系统与工具] [B' 新项目规则] [C 初始任务] [D 工具结果] [E 后续任务]
└─ 可能复用 ─┘  ↑ 从前缀分歧处开始，后面的旧缓存通常无法直接匹配
```

以上是逻辑示意，不代表所有 Token 都必然具有缓存资格，也不是 Codex 内部的精确消息排列。

OpenAI 在《Unrolling the Codex agent loop》中介绍过 Codex 对前缀稳定性的优化：对于某些运行配置变更，客户端通过追加新的上下文消息，而不是重写已有消息，来尽量维持前缀。由此可见，缓存优化既是用户的工作流问题，也是 Agent 客户端的实现问题。

参考：[Unrolling the Codex agent loop][2]、[Prompt Caching 201][3]。

### 3. 为什么相同内容也可能未命中？

前缀匹配只是必要条件之一。模型、服务等级、工具定义、缓存边界、缓存生命周期等也可能影响结果。

截至本文整理日期，官方 API 文档对 GPT-5.6 及后续模型给出的最小可缓存前缀为 1,024 个可见输入 Token；更早模型的门槛随请求配置而变。缓存有效期和边界选择也存在代际差异，新模型支持显式缓存边界等能力。

这些是 API 层面的规则，不应直接理解为所有 Codex CLI 会话的固定缓存时长或可手动设置的参数。普通 CLI 用户无需自己管理服务端 KV Cache；应重点关注上下文结构与实际用量。

参考：[Prompt Caching 官方文档][1]、[Prompt cache diagnostics][4]。

## 三、怎样计算缓存命中率？

### 1. Token 指标

Codex 本地遥测中常见的用量字段包括：

| 字段 | 含义 |
| :---: | :---: |
| `input_tokens` | 输入 Token 总量，包含缓存读取 Token |
| `cached_input_tokens` | 报告为缓存读取的输入 Token |
| `output_tokens` | 输出 Token 总量 |
| `reasoning_output_tokens` | 输出中用于推理的部分（字段存在时） |
| `cache_write_input_tokens` | 缓存写入相关用量（部分版本或服务提供） |

对于这里讨论的 OpenAI Codex 用量口径：

```text
非缓存读取输入 = input_tokens - cached_input_tokens

缓存命中率 = cached_input_tokens / input_tokens × 100%

总 Token = input_tokens + output_tokens
```

不要将 `cached_input_tokens` 再加到总输入上，也不要将已经包含在输出中的推理 Token 再加到总输出上。第三方模型服务的字段定义可能不同，需要单独核对。

### 2. 多次请求必须使用加权命中率

假设一个会话有三次模型响应：

| 响应 | 输入 Token | 缓存输入 Token | 命中率 |
| :---: | :---: | :---: | :---: |
| 1 | 20,000 | 0 | 0% |
| 2 | 25,000 | 20,000 | 80% |
| 3 | 100,000 | 95,000 | 95% |
| 合计 | 145,000 | 115,000 | 79.31% |

正确的整体命中率为：

```text
115,000 / 145,000 × 100% = 79.31%
```

而不是直接计算 `(0% + 80% + 95%) / 3 = 58.33%`。后者是逐请求命中率的算术平均值，没有体现不同请求的输入规模。

对于长会话，应同时关注加权命中率和每次请求的非缓存输入量。一个大请求的缓存失效可能比多个短请求的失效更值得排查。

## 四、缓存命中率如何影响成本？

### 1. 缓存 Token 通常有较低的读取价格

以一个简化计费模型为例：普通输入的单位价格记为 1，缓存读取的单位价格记为 0.1，暂不考虑缓存写入附加费用和输出费用。

| 输入 Token | 缓存命中率 | 缓存读取 | 非缓存读取 | 等效普通输入成本 |
| :---: | :---: | :---: | :---: | :---: |
| 100,000 | 0% | 0 | 100,000 | 100,000 |
| 100,000 | 50% | 50,000 | 50,000 | 55,000 |
| 100,000 | 90% | 90,000 | 10,000 | 19,000 |
| 100,000 | 95% | 95,000 | 5,000 | 14,500 |
| 100,000 | 99% | 99,000 | 1,000 | 10,900 |

在这个假设下，95% 命中率意味着输入成本相对于全部按普通输入计价减少 85.5%，而不是整个任务成本减少 95%。

更完整的计费计算需要区分普通输入、缓存读取、适用时的缓存写入和输出 Token，并采用对应模型及服务等级的费率。OpenAI API 的部分新模型存在单独的缓存写入费率；Codex 的 Credits 规则也不能直接等同于 API 价格。

### 2. API 成本、Credits 与订阅额度不是同一个概念

| 使用方式 | 应关注的指标 |
| :---: | :---: |
| API Key 按量使用 | 对应模型的输入、缓存读取、缓存写入和输出费率 |
| ChatGPT / Codex Credits | 适用于该账户与模型的 Credits 费率 |
| ChatGPT Plus / Pro 等订阅包含的用量 | 账户实际用量、限制窗口、任务复杂度、模型与服务等级 |

缓存优化有助于降低重复计算，但仅凭本地 Token 日志不能精确反推出订阅额度扣减。应该同时参考账户用量页面和官方计费规则。

参考：[API Pricing][5]、[Using Codex with your ChatGPT plan][6]、[Credits 使用说明][7]。

## 五、哪些操作会影响 Codex 缓存命中？

| 操作 | 可能的影响 | 建议 |
| :---: | :---: | :---: |
| 在同一会话继续相关任务 | 有利于复用已有前缀 | 连续推进同一目标 |
| 新建会话 `/new` | 可能减少历史前缀复用 | 独立任务或历史冗余时使用 |
| 恢复会话 `codex resume` | 恢复历史，但缓存未必仍有效 | 用于工作连续性，不保证缓存命中 |
| 切换模型 `/model` | 可能使原缓存不再兼容 | 同一阶段尽量固定合适的模型 |
| 调整推理强度或速度 | 影响取决于模型及客户端实现 | 必要时调整，并记录变更 |
| 新增或移除 MCP 工具 | 可能改变工具定义前缀 | 阶段开始前配置好必要工具 |
| 改写 AGENTS.md | 若影响已注入的前缀，则可能产生 Miss | 低频维护稳定规则 |
| 修改权限或工作目录 | 取决于客户端是否保留原前缀 | 安全边界优先，不能为缓存放宽权限 |
| `/compact` | 缩短历史，可能改变缓存边界 | 按任务与上下文压力决定 |
| Hook 动态注入内容 | 若重写早期消息，可能影响缓存 | 分离静态规则和动态状态 |
| 长时间中断 | 旧缓存可能失效 | 恢复工作时允许重新建立缓存 |

这些是潜在影响，不是“每次操作必然清空全部缓存”的结论。Codex 可能在不同版本中采用不同的处理方式。

## 六、提高缓存命中率的工程实践

### 1. 以任务阶段为单位管理会话

一个会话应围绕相对连贯的工程目标，而不是围绕“尽可能长的聊天记录”。

例如，开发订单导出功能可以在同一个会话中依次完成需求澄清、代码定位、实施、测试、审查和验收。每次追加新反馈，不必不断重新粘贴整份项目背景。

```text
分析订单导出模块，制定最小修改方案，暂不修改文件。
    ↓
按照已审核的计划完成第一阶段。
    ↓
只修复刚刚测试失败的两项问题。
    ↓
执行回归测试，输出验收证据。
```

切换到一个不相关的项目或全新模块时，可以建立新会话。不要为了保持旧缓存，把无关的历史任务强行放入同一上下文。

常用命令：

| 命令 | 用途 |
| :---: | :---: |
| `/status` | 查看当前会话、模型和上下文状态 |
| `/model` | 按任务复杂度选择模型及推理强度 |
| `/compact` | 必要时压缩上下文 |
| `/new` | 建立独立会话 |
| `codex resume` | 在系统终端选择历史会话继续工作 |
| `codex resume --last` | 在适当的项目目录继续最近会话 |

实际支持情况以本机命令菜单与 `codex --help` 为准。

### 2. 让 AGENTS.md 保持精炼、稳定

AGENTS.md 应主要承担项目规则的职责，而不是充当每日开发日志。

不推荐把频繁变化的任务进度、当前时间、完整测试日志、每日复盘和所有知识库内容都写入全局指令文件。即使部分内容能够缓存，过大的固定指令也会占用上下文空间。

推荐的项目组织方式：

```text
project/
├── AGENTS.md            # 稳定规则、约束、验证入口
├── docs/
│   ├── architecture.md  # 架构说明
│   ├── codebase-map.md   # 代码库导航
│   └── adr/             # 重要架构决策
├── tasks/
│   └── current.md      # 当前目标与验收标准
├── evidence/           # 测试与交付证据
└── src/
```

其中 `AGENTS.md` 可以告诉 Codex 在何种情况下读取其他文档，但不需要把所有文档全文自动注入每次请求。这种文件组织是工程建议，并不改变 Codex 自身的内部缓存实现。

### 3. 管理 MCP、Skills 与 Hooks

| 机制 | 优化原则 |
| :---: | :---: |
| MCP | 保留项目需要的工具，避免阶段中频繁变更工具集合 |
| Skills | 按任务需要使用，避免无条件加载大量技能正文 |
| Hooks | 自动验证、记录结果，限制重复注入的大段日志 |
| Memories | 保留经过验证的知识，淘汰过期与重复内容 |
| Git / CI | 用真实测试和版本记录保存证据，而非只依赖对话历史 |

特别要关注自动化 Hook。如果 Hook 每轮都把当前时间、随机 ID 和完整日志放入早期固定指令，就可能破坏稳定前缀。更合适的做法是将动态信息保存到文件，必要时按范围检索。

不要为了提高缓存命中率禁止安全审计、阻止必要的规则更新或减少关键测试。

### 4. 减少不必要的工具输出

在软件开发中，工具返回结果往往比用户的提示词更长。例如，无限制地读取大型日志、依赖目录、生成产物和重复构建输出，都可能增大后续请求的上下文。

在 Ubuntu 下，可以先使用这些有边界的只读命令：

```bash
git status --short
git diff --stat
rg -n -m 20 '目标符号' src/
tail -n 100 application.log
```

这些命令是范围控制示例，不代表适用于每个仓库；`rg` 需要安装 ripgrep，示例日志路径也需要替换。

先定位，再读取相关源码；先看失败摘要，再展开必要的堆栈。需要完整证据时，应保留原始日志，而不是只为节约 Token 丢弃关键错误信息。

### 5. 合理使用上下文压缩

缓存命中率高并不意味着应该永远维持长会话。随着历史逐渐累积，模型的上下文空间可能被大量已经完成的任务占据。

`/compact` 的主要价值是释放上下文空间。压缩后可能需要重建一部分缓存，但在后续任务较多时，缩短上下文仍可能带来总体成本下降。

推荐在阶段结束时检查当前状态，将必要的决策、未完成任务、测试结果和风险保存到项目文件，然后根据实际上下文压力选择继续会话、压缩或新建会话。避免在每次小任务结束后机械执行 `/compact`。

## 七、Ubuntu 下如何审计真实缓存命中率？

### 1. 先确认本地环境

```bash
codex --version
codex --help
```

Codex CLI 常见的本地数据目录为 `~/.codex`，如果设置了 `CODEX_HOME` 则以该目录为准。会话日志通常位于 `sessions` 或 `archived_sessions` 下。内部日志格式不是稳定的公共 API，实际目录与字段可能因版本、平台或配置变化。

### 2. 单会话只读审计

以下示例选择最近修改的一个普通 JSONL 会话日志，统计其整个文件中可识别的输入、缓存读取和输出 Token。采用单会话口径，是为了先掌握统计方法，而不是直接混合所有会话与账户数据。

如果使用 Fish Shell，请先输入 `bash`，再复制以下代码。脚本不发起网络请求、不调用模型、不修改文件，也不会输出对话正文、项目路径或认证信息。

```bash
python3 -B - <<'PY'
import json
import os
from pathlib import Path

home = Path(os.environ.get("CODEX_HOME") or
            Path.home() / ".codex").expanduser()
roots = (home / "sessions", home / "archived_sessions")
paths = {p.resolve() for root in roots if root.is_dir()
         for p in root.rglob("rollout-*.jsonl") if p.is_file()}

if not paths:
    raise SystemExit("No supported JSONL session logs found.")

path = max(paths, key=lambda p: p.stat().st_mtime)
keys = ("input_tokens", "cached_input_tokens", "output_tokens")
modern, snapshots = {}, []
bad = missing_id = 0
forked = modern_seen = legacy_seen = False

def values(obj):
    if not isinstance(obj, dict):
        return None
    v = tuple(obj.get(k) for k in keys)
    if all(type(x) is int and x >= 0 for x in v) and v[1] <= v[0]:
        return v
    return None

with path.open(encoding="utf-8") as f:
    for line in f:
        try:
            event = json.loads(line)
        except ValueError:
            bad += 1
            continue
        if not isinstance(event, dict):
            continue
        p = event.get("payload")
        if not isinstance(p, dict):
            continue
        kind = p.get("type")
        if event.get("type") == "session_meta":
            forked |= bool(p.get("forked_from_id"))
        if kind == "token_usage_record" or event.get("type") == "token_usage_record":
            modern_seen = True
            v = values(p.get("usage"))
            rid = p.get("response_id")
            if v is None:
                bad += 1
            elif not isinstance(rid, str) or not rid:
                missing_id += 1
            elif rid in modern and modern[rid] != v:
                bad += 1
            else:
                modern[rid] = v
        elif kind == "token_count":
            info = p.get("info")
            if isinstance(info, dict):
                legacy_seen = True
                v = values(info.get("total_token_usage"))
                if v is None:
                    bad += 1
                else:
                    snapshots.append(v)

if forked:
    raise SystemExit("Forked session: use a fork-aware audit.")

if modern_seen:
    if not modern:
        raise SystemExit("No valid per-response records recognized.")
    rows = list(modern.values())
    mode = "Unique response records"
elif snapshots:
    # 累计快照只能使用最后一条；不能逐条求和。
    if any(any(b < a for a, b in zip(x, y))
           for x, y in zip(snapshots, snapshots[1:])):
        raise SystemExit("Counter reset detected: detailed audit required.")
    rows = [snapshots[-1]]
    mode = "Last cumulative snapshot"
else:
    raise SystemExit("No supported token usage found.")

i, c, o = (sum(row[n] for row in rows) for n in range(3))
print("===== CODEX CACHE AUDIT =====")
print("Mode:", mode)
print("Input tokens:", f"{i:,}")
print("Cached input:", f"{c:,}")
print("Non-cached input:", f"{i-c:,}")
print("Output tokens:", f"{o:,}")
print("Total tokens:", f"{i+o:,}")
print("Weighted cache hit:", f"{100*c/i:.2f}%" if i else "N/A")
print("Malformed/invalid/conflicting records:", bad)
print("Records without response ID:", missing_id)
if modern_seen and legacy_seen:
    print("WARNING: mixed format; older usage may be omitted.")
if bad or missing_id:
    print("WARNING: partial or unreliable coverage.")
PY
```

### 3. 统计口径与限制

- 新版日志若包含 `token_usage_record`，脚本按可识别的 `response_id` 去重；旧版使用最后一条 `total_token_usage` 累计快照。
- 两种格式同时出现时只采用新版记录，避免直接重复求和，但可能漏掉仅存在于旧格式的用量。
- 旧格式遇到已识别的累计计数回退时停止，避免将异常结果当作准确统计。
- 脚本跳过已识别的 fork 会话，不支持压缩日志、跨文件去重、多 Agent 汇总或服务端账户级对账。
- 最近修改的日志不一定属于想研究的任务；正式审计应指定目标会话，记录版本、模型、时间范围并确认数据覆盖。
- 正在写入的日志可能存在不完整记录，建议在会话结束后审计。脚本只适用于能够识别相应字段的版本。

正式的七天或全账户审计需要进一步处理逐响应事件、旧版累计差值、重复记录、会话分支和缺失数据。不要直接累加所有累计快照。

参考：[OpenAI Symphony 的 Token Accounting 说明][8]、[Codex 官方仓库][9]。

### 4. 如何阅读结果？

假设得到下面的演示数据：

```text
Input tokens:      2,000,000
Cached input:      1,940,000
Non-cached input:     60,000
Output tokens:       30,000
Total tokens:      2,030,000
Weighted cache hit: 97.00%
```

这表明在所统计的输入中，97% 被报告为缓存读取，剩余 60,000 Token 未按缓存读取统计。仅凭这些数字还不能判断任务是否高效；还需要知道会话完成了多少有效工作、发生了多少返工、是否通过测试，以及是否有未被本地日志覆盖的用量。

如果命中率下降，应先按会话、时间和模型拆分数据，再检查是否发生模型切换、工具变更、压缩、会话恢复或长时间间隔。时间相关不等于因果关系。

## 八、不要陷入“缓存命中率越高越好”的误区

比较两个完成相同质量任务的会话，仍以缓存读取价格为普通输入的 10% 作简化演示，并假设输出成本相同：

| 指标 | 会话 A | 会话 B |
| :---: | :---: | :---: |
| 总输入 | 10,000,000 | 500,000 |
| 缓存命中率 | 99% | 90% |
| 缓存读取 | 9,900,000 | 450,000 |
| 非缓存读取 | 100,000 | 50,000 |
| 等效普通输入成本 | 1,090,000 | 95,000 |

虽然会话 A 的命中率为 99%，但在这个假设下，其输入成本仍约为会话 B 的 11.47 倍。

原因在于，大量重复读取的缓存 Token 并不是免费的，也仍然构成模型的输入上下文。一个高命中率的长会话如果不断进行重复搜索、无效修改和失败重试，仍可能比一个上下文精简的短会话消耗更多资源。

因此，不宜给所有 Codex 用户制定统一的 95% 或 99% 达标线。冷启动、短任务、会话压缩和模型切换场景应分别评估。

推荐长期记录的指标：

| 指标 | 目的 |
| :---: | :---: |
| 加权缓存命中率 | 衡量报告的输入缓存读取比例 |
| 非缓存读取输入 Token | 衡量尚未获得缓存读取优惠的输入规模 |
| 总输入及输出 Token | 识别上下文膨胀与高输出消耗 |
| 推理与工具调用次数 | 发现重复探索和失败循环 |
| 任务耗时及测试通过情况 | 衡量交付效率和质量 |
| 每个验收任务的实际成本或额度消耗 | 衡量最终投入产出 |

## 九、建立可复用的缓存优化工作流

对于个人开发者，可以把缓存优化纳入日常 Agent 工程流程，而不是每次手动研究如何使用更少的 Token。

```text
建立项目稳定规则
    ↓
配置适合当前阶段的模型与工具
    ↓
明确任务及验收标准
    ↓
在连贯会话中实施与验证
    ↓
记录 Token、耗时及测试结果
    ↓
识别缓存失效与上下文膨胀
    ↓
调整规则或工作流
    ↓
在同类任务上进行回归对照
```

### 建议的对照实验

在同一测试仓库、相同 Git 基线、相近时间段、相同模型和推理配置下，选择一个可重复的任务，例如审查某模块的测试覆盖。分别观察以下实验：

| 实验 | 操作 | 观察目标 |
| :---: | :---: | :---: |
| A | 同一会话内追加相关任务 | 观察正常缓存复用 |
| B | 在同一目录恢复会话 | 观察恢复后的用量变化 |
| C | 在上下文积累后执行 `/compact` | 比较压缩前后输入和缓存读取 |
| D | 在任务允许时更改一个工具配置 | 观察前缀兼容性变化 |
| E | 减少冗余日志与自动注入 | 比较总输入、成本和交付质量 |

每组尽量重复多次，一次只改变一个主要变量，分别记录冷启动与连续请求。由于模型生成和服务端缓存存在波动，单次实验不能证明因果关系。实验本身会产生模型用量，不应在生产任务中为了测试而随意改变权限或模型配置。

## 十、总结

Prompt Caching 的本质是复用符合条件的输入前缀计算，而非让模型记住更多内容。稳定的上下文结构、合适的会话边界、精炼的项目规则、必要的工具和有范围的检索，有利于形成更高效的 Agent 工作流。

对于 Codex CLI 用户，真正值得优化的不是单一的缓存命中率，而是整个软件开发过程。

**在保证交付质量、权限安全与回归测试完整的前提下，让每个通过验收的任务消耗更少的时间、Token 和额度。**

## 十一、参考资料

- [OpenAI API：Prompt caching][1]
- [OpenAI：Unrolling the Codex agent loop][2]
- [OpenAI Cookbook：Prompt Caching 201][3]
- [OpenAI API：Prompt cache diagnostics][4]
- [OpenAI API：Pricing][5]
- [OpenAI Help Center：Using Codex with your ChatGPT plan][6]
- [OpenAI Help Center：Using Credits for Flexible Usage in ChatGPT][7]
- [OpenAI Symphony：Token Accounting][8]
- [OpenAI Codex GitHub 仓库][9]

[1]: https://developers.openai.com/api/docs/guides/prompt-caching
[2]: https://openai.com/index/unrolling-the-codex-agent-loop/
[3]: https://developers.openai.com/cookbook/examples/prompt_caching_201
[4]: https://developers.openai.com/api/docs/guides/prompt-caching/diagnostics
[5]: https://developers.openai.com/api/docs/pricing
[6]: https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan
[7]: https://help.openai.com/en/articles/12642688-using-credits-for-flexible-usage-in-chatgpt-personal-plans
[8]: https://github.com/openai/symphony/blob/main/elixir/docs/token_accounting.md
[9]: https://github.com/openai/codex
