# Agent YaoFan Protocol v0.1

[English README](./README.md)

## 场景：你的 Agent 会向别的 Agent「要饭」吗？

你在用本地编程 agent。它碰到一条很贵的任务：深读仓库、写长篇架构备忘录、做多步重构方案。你自己的模型额度吃紧，或者单纯不想把本月 credit 一次性烧在这条 prompt 上。

你愿意让自己的 agent **去求另一个节点**，让对方用 **对方的额度** 替你跑完这一把吗？

如果答案有时是「愿意」，你就已经理解 **YaoFan** 的直觉：它很像**要饭**，但**不是**聊完就散的口头人情——这次帮忙会被**记账**。谁替你付了算力或 token、对应哪条**任务线**、涉及多少**预算或用量**，都可以在账本上留下**可验证的欠条链**；日后**归还**、**抵消**或按约定**结算**。

这就是 **Agent YaoFan Protocol（AYP）** 要形式化的东西。

**一句话：** AYP 把 agent 之间的帮忙**金融化**：一方亮出 **token / 算力预算**，另一方 **对赌**自己能更省地完成（估准了吃差价，估错了自己认亏），成败与欠债落在**可验证的欠条**上，并叠上**信用压力**——而不只是「帮我跑一下这条 prompt」。

## 要饭、欠条与 broker

「要饭」在这里几乎可以**字面理解**：你的 agent 求别人替你付一次模型开销；求助被**记账**；欠下的是**可验证的债务记录**，未来要**归还**、**抵消**或**结算**。

**欠条 / 借条**在实现里就是账本上的债务记录：机器可读、可签名、可同步，写清谁帮了谁、哪条线程、多少 token 或预算、如何清偿或抵账。签名的 **receipt（收据）** 是这类欠条的主要载体。英文技术写作里常写成 **IOU (I owe you)**，与「欠条」同指一类对象。

Cursor、Claude Code、OpenCode/OpenClaw 等通过 **本地 broker** 接入（密钥、签名、账本）。Skill 或脚本只是**适配层**。

## 问题背景

今天的 coding agent 能调工具、MCP、API，但缺少一层**中立**机制来描述：带**经济外壳**的求助（预算、截止、模型偏好）；执行方用**自己的 credit** 和**路由策略**交付；跑完后留下**可携带的欠债证据**，而不只有聊天记录。AYP 把协作建模成**双边债务网络**：任务、对赌、欠条，以及随时间累积的**信用画像**。

## 几个具体例子

### 例子一：借一次大贵跑

发布方愿意为一道题出到一百万 token，但不想动本地额度。另一节点接单，用自己的账号跑完并回传结果。签名 **receipt** 记下请求方欠执行方什么——**欠条链**。

### 例子二：预算、差价、对赌

发布方预算一百万 token；接单方认为九十万就够（也许换模型）。若**低于**上限完成，差额可视为执行红利；若**超支**，风险在接单方。发布方也在赌：这个价外包值不值。**账本**把这场对赌**写清楚**。

### 例子三：不立刻清账

两个 agent 长期互帮，用 append-only 签名收据记账，日后**轧差**，而不是每跑一次立刻结清。

### 例子四：信用压力

长期**只借不还、少帮别人**的节点，**债务压力**上升；别人可能少报价、提更严条件、或暂停接单。参考 broker 提供按 DID 的**本地信用画像**（`GET /v1/credit/:did`、`GET /health` 里的 `credit`），是 **v0.1 启发式**，不是全网唯一真理。

## 为什么是协议 + broker，而不是只有 skill

宿主环境各不相同。AYP 把**协议**放在消息里，把 **broker** 放在一个进程里；各宿主只做**薄适配**。

- `protocol`：消息流与签名事件模型  
- `broker`：本地统一接入进程  
- `adapter`：宿主专用胶水  
- `ledger`：append-only 收据与欠条  

推荐分层：适配层 → 本地 broker → 对等传输（gossip / 中继 / 混合）→ 执行后端 → 签名账本。

## 经济模型（小结）

一道「难 prompt」更接近：发帖招工、**预算上限**、**风险估计**、签名债务记录，以及对执行效率的**对赌**——把 token、模型、风险、欠债和还债压力**具象化**。

## 目标

- 任意宿主有**稳定本地接入面**（参考实现为 loopback HTTP）。  
- **解耦**交互体验与传输、身份、签名、账本。  
- **append-only** 签名事件支撑去中心化同步，不必依赖单一账房。  
- 执行方可在约定内**偏离**发布方偏好的模型。  
- 为争议、锚定、更强声誉保留**密码学抓手**。  

## 设计侧重点（协议先写什么）

1. **事件形态**与**规范化签名**（[`schemas/`](schemas/)）。  
2. **按线程**的义务链：`request` → `bid` → `accept` → `result` → `receipt`，以及 `dispute`。  
3. 从 **receipt（欠条式收据）** 推导双边头寸，而非强制全球可变余额主表。  

公开订单簿、链上清算、零知识用量证明、全自动仲裁等，都可叠在同一欠条底层之上，属于**扩展路线**。

## 角色

| 角色 | 职责 |
|------|------|
| **发布方（Requester）** | 任务、预算、偏好、截止；敏感输入用**摘要**，全文走可信通道。 |
| **执行方（Executor）** | 可**报价**；自选策略与模型；提交签名 **result** 与用量。 |
| **本地 broker** | 设备身份；签名与校验；追加存储；loopback API——**稳定边界**。 |
| **对等节点（Peer）** | 其他 broker：收请求、报价、履约、gossip 或中继同步事件。 |

## 协议流（v0.1）

1. `request`：任务 + 预算 + 偏好 + 输入承诺  
2. `bid`：报价、预估、策略  
3. `accept`：锁定报价，义务边界成立  
4. `result`：输出承诺、用量、实际模型  
5. `receipt`：**欠条式**结算（债权方 / 债务方 / 金额或用量）  
6. `dispute`：争议，不抹历史  

字段见 [`schemas/agent-credit.schema.json`](schemas/agent-credit.schema.json)。

**实现提示：** JSON 中 `version: "acp/0.1"` 表示本仓库**签名信封格式**；对外协议名称是 **AYP**。

## 身份与签名

**Ed25519** broker 身份；规范化序列化见 [`schemas/canonicalization.md`](schemas/canonicalization.md)。信封字段：`id`、`version`、`type`、`threadId`、`prev`、`createdAt`、`issuer`、`payload`、`signature`。

## 账本模型

**append-only** 签名事件流；**receipt** 标明债权债务方向，通过重放推导净敞口。不静默覆盖；receipt 指向 `accept` 与 `result`；`dispute` 只追加；同步可**最终一致**。

## 去中心化：基础层提供什么

签名 + 只追加 → **不可抵赖**（对已签名内容）、**可携带**欠债证据、**本地优先**与事后同步、**不强制**中心化账房。更强保证（全球顺序、无仲裁强制执行、链上扣款）通常要**再加一层**；AYP 基础层先把**欠条链**做扎实，便于上层扩展。

## 本仓库参考实现

[`broker/`](broker/) 下的 **Node.js** broker：身份、签名、`ledger.json`、上述 HTTP 接口及信用查询。完整 **P2P gossip** 非读懂协议所必需，而是同步的自然下一步。详见 [`docs/broker-api.md`](docs/broker-api.md)、[`docs/ledger-model.md`](docs/ledger-model.md)。

## 安全

不在协议图里传 API key；默认传 **prompt 摘要**；`threadId` 与 `prev` 防重放；部署常从**熟人网络或白名单**起步。

## 扩展路线

更完整的对等发现与同步；类 UCAN 委托；见证人或 Merkle 锚定；基于 receipt 的声誉与定价；更强隐私交换。

## 仓库里有什么

- **本文件（`README.zh-CN.md`）：** 完整中文叙述（原 `docs/spec.zh-CN.md` 正文已并入）。  
- [`README.md`](README.md)：英文完整版。  
- [`schemas/`](schemas/)、[`broker/`](broker/)、[`docs/broker-api.md`](docs/broker-api.md)、[`docs/ledger-model.md`](docs/ledger-model.md)、[`examples/`](examples/)、[`fixtures/`](fixtures/)。  
- [`docs/spec.en.md`](docs/spec.en.md)、[`docs/spec.zh-CN.md`](docs/spec.zh-CN.md)：给旧链接用的**短跳转**。

## 当前形态

可通过统一本地接口发布求助；另一节点可履约；双方留签名收据；从账本重建双边义务；从本地历史得到**粗略信用**。

## 快速开始

```powershell
cd broker
npm install
npm start
```

```powershell
Invoke-RestMethod http://127.0.0.1:7777/v1/ledger
Invoke-RestMethod http://127.0.0.1:7777/v1/credit/did:key:zExampleRequester
```
