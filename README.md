# dsh-t3-model-picker-enhanced

[English](./README.en.md) · 简体中文

[![NPM](https://img.shields.io/npm/v/dsh-t3-model-picker-enhanced)](https://www.npmjs.com/package/dsh-t3-model-picker-enhanced)
[![Downloads](https://img.shields.io/npm/dm/dsh-t3-model-picker-enhanced)](https://www.npmjs.com/package/dsh-t3-model-picker-enhanced)
[![Github](https://img.shields.io/github/stars/DingLiPlus/dsh-t3-model-picker-enhanced?style=flat)](https://github.com/DingLiPlus/dsh-t3-model-picker-enhanced)
[![License](https://img.shields.io/github/license/DingLiPlus/dsh-t3-model-picker-enhanced)](LICENSE)

> **基于 [yusufameri/dsh-t3-model-picker](https://github.com/yusufameri/dsh-t3-model-picker) 的非官方增强版。**
> 本仓库基于上游 `dsh-t3-model-picker@1.1.0`（MIT）修改而来，保留其全部模型选择体验，并补齐推理等级外显、智能体团队协作入口与侧栏的「全部」分组。不是上游官方版本，也不代表原作者背书。

为 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 输入框打造的 T3 风格模型选择器增强版。

![增强版 T3 模型选择器效果图：触发器外显推理等级，底栏提供推理等级与智能体团队协作](https://raw.githubusercontent.com/DingLiPlus/dsh-t3-model-picker-enhanced/main/assets/preview.png)

*实机效果：触发器外显当前推理等级（High），点击胶囊即可独立切换；底栏「推理等级」值右对齐，「智能体团队协作」与上方标签同样弱化，右侧以品牌色圆点胶囊显示开启状态。*

## 相比上游的改动

### 1. 外显当前推理等级

触发器分为模型区与推理等级胶囊两个独立点击目标：模型名、图标和箭头打开模型选择器；模型名后的轻量胶囊显示当前生效的推理等级，点击它直接打开紧凑的等级菜单，选中即切换并关闭：

```text
[◆] deepseek-flash · [High]  ⌄
```

- 等级名称只使用宿主声明，不硬编码、不改写。
- 默认档无法解析为具体等级时显示「默认」，并使用更弱的中性样式。
- 模型未声明推理元数据时整段隐藏。
- 点击胶囊只切换推理等级，不改变当前模型，也不会打开模型选择器；底栏「推理等级」入口保持不变。
- 胶囊菜单支持方向键循环、Home/End、Enter 选择与 Esc 关闭；关闭或选中后焦点回到胶囊，忙碌或锁定时胶囊同步禁用。
- 模型名过长时优先省略模型名，等级保持可见；完整内容保留在模型按钮的 `title` 与 `aria-label`，胶囊另有自己的「切换推理等级，当前 …」无障碍标签。
- 模型按钮标题与无障碍标签继续保持「模型 · 推理等级 · 快捷键」结构。

### 2. 恢复「智能体团队协作」选项

上游 T3 选择器以低优先级覆盖了官方模型菜单，却未接管官方菜单的子槽，导致宿主提供的「智能体团队协作」入口被一并遮住。本版本在面板底栏恢复该入口：

```text
├──────────────────────────────────────────┤
│  推理等级                          高  › │  ← 模型级
├──────────────────────────────────────────┤
│  智能体团队协作                开启/关闭 › │  ← 会话级
└──────────────────────────────────────────┘
```

- 直接渲染宿主注册在 `conversation.input.model.options` 的条目，并打开宿主注册在 `conversation.input.model.pane` 的官方详情页。
- 「开启智能体团队协作」开关、官方说明文案、开启/关闭、失败提示与关闭确认弹窗全部沿用宿主实现。
- 开启后摘要状态显示为带品牌色圆点的浅底胶囊；关闭时为中性主要色文字。
- 宿主后续新增的模型菜单附加项也会自动出现在底栏；条目增删会实时刷新。
- 不支持的宿主、条目缺失或单个条目抛错时自动降级，不影响 T3 触发器和其余模型功能。

### 3. 侧栏新增「全部」分组

在 44px 左侧图标栏中，「收藏」下方新增「全部」分组（网格图标），与收藏按钮一起位于分割线上方，其后仍按目录顺序排列各提供方。

- 「全部」按目录顺序平铺列出所有提供方的全部模型；每行底部仍带所属提供方图标与名称，可据此区分来源。
- 行内星标照常收藏/取消收藏，且不会离开「全部」分组；`Cmd/Ctrl+1…9` 同样作用于当前「全部」列表的前九行。
- 默认分组保持不变：有收藏时打开「收藏」，否则打开当前模型所在提供方；详情子页返回时恢复之前选中的分组。

### 4. 交互与视觉打磨

- **当前模型一眼可辨**：列表中正在使用的模型行带 1px 品牌色圆角边框与淡品牌色底，配加粗名称与品牌色对钩，不额外添加文字徽标；即使该行处于键盘高亮或鼠标悬停状态，也保留品牌色边框与底色而不会被普通悬停色冲淡。推理等级页的当前等级使用同一套标记。
- **列表高亮左右对称**：模型列表左右留白一致，并为滚动条在两侧同时预留等宽槽位，使键盘高亮/悬停色底到面板左右边缘的间距在有无滚动条时都相等。
- **底栏悬停完全一致**：推理等级、宿主渲染的「智能体团队协作」及其他行式控件共用同一个悬停色底；「智能体团队协作」行去掉宿主自带的圆角和四周留白，改为与「推理等级」相同的整行满宽、直角、`8px 12px` 内边距与 `34px` 高度，两行悬停底色区域完全重合。
- **底栏对齐**：推理等级值（如 `High`）右对齐；「智能体团队协作」标签与「推理等级」标签使用相同的弱化说明色，右侧状态值与 `High` 使用相同的主要色。
- **详情子页**：推理等级与团队协作详情页隐藏无效的搜索框和厂商栏，改为「‹ 返回 + 标题（+ 当前模型）」，返回时恢复原来的厂商页与搜索词。
- **键盘可达**：推理等级页从当前生效等级开始聚焦，方向键移动高亮并同步焦点；`Esc` 先返回上一层，再按才关闭整个面板。
- **尺寸与锚点**：存在宿主选项时面板高度由 `346px` 增至 `392px`，并用 `ResizeObserver` 跟随内容尺寸变化，保持底部箭头对齐触发器。
- **错误隔离**：每个宿主条目与详情面板都有独立错误边界；官方组件出错时只隐藏受影响项，T3 自身保持可用。
- **兼容宿主条目形状**：`SlotCore` 把 `component`、`inject`、`locale` 放在条目顶层，`id/key` 放在 `options` 内；适配真实结构而不重复声明已被官方占用的子槽。

## 保留的上游能力

- 44px 提供方图标栏，收藏置顶（紧随其后的「全部」分组为增强版新增，见上文）。
- 跨提供方搜索与按提供方分组的结果。
- 收藏（`localStorage`，键 `dsh.t3-model-picker.favorites.v1`）。
- `Cmd/Ctrl+Shift+M` 全局切换面板。
- `Cmd/Ctrl+1…9` 跳转到面板内前九个可见行。
- 不可用模型标记与底部推理等级选择行。

## 安装

从 npm 安装（推荐，当前版本 `0.3.1`）：

```sh
dsh plugin --profile web add dsh-t3-model-picker-enhanced
```

或直接从 GitHub 安装最新源码：

```sh
dsh plugin --profile web add github:DingLiPlus/dsh-t3-model-picker-enhanced
```

本增强版以独立 npm 包 [`dsh-t3-model-picker-enhanced`](https://www.npmjs.com/package/dsh-t3-model-picker-enhanced) 发布，不会覆盖上游 `dsh-t3-model-picker`。桌面端可在 DSH 的「插件」页面搜索/添加 `dsh-t3-model-picker-enhanced`，或参考上游方式将包放入对应 profile 的 `node_modules` 并在插件页启用。安装后若未立即出现，请重载 DSH 窗口。

卸载后恢复 DSH 自带的模型选择器。

## 开发与测试

无构建步骤，源码即运行产物。本仓库已包含可直接运行的组件测试：

```sh
npm install
npm test
npm run check
```

发布流程（release-please 版本 PR + npm Trusted Publishing）见 [RELEASING.md](RELEASING.md)。

测试使用 `jsdom + React 18`，覆盖 13 组场景：等级外显的默认/显式/回退/缺失、胶囊独立打开推理等级菜单并切换、胶囊菜单键盘循环/Esc/焦点回归与主触发器衔接、底栏顺序与不重复声明子槽、官方条目注入与本地化、开关成功/失败/重试、`dismiss` 与忙碌锁定、子页返回与搜索恢复、推理等级聚焦/Esc/选择、缺失条目及动态注册/异常隔离、侧栏「全部」分组的位置与全量目录排序/跨提供方选择、「全部」与收藏的联动、当前模型标记的 1px 边框/底色与列表对称边距、底栏两行悬停样式一致与切换后迁移，以及插件显示名称/中文描述/双语 locale 与自包含 SVG 图标资源。另有仓库根的 `picker.test.cjs`（11 个用例）额外覆盖 WorkBuddy 兼容：注入 t 不被覆盖、`conversation.input.model.label` 槽位渲染与徽章回退。

| 文件 | 作用 |
| --- | --- |
| `client.js` | 全部功能：选择器 UI、样式、快捷键、宿主条目桥接与错误边界 |
| `index.js` | Host 半部占位（无服务端逻辑） |
| `cordis.patch.yml` | 向 profile 注册 `t3-model-picker` bundle |
| `package.json` | DSH bundle/client 清单、开发依赖与测试脚本 |
| `test.cjs` | jsdom + React 组件行为测试 |

修改 `client.js` 后重载 DSH 页面即可生效。

## 兼容性说明

- 本增强版在 **DSH Desktop `0.3.0-rc.2`** 上开发并实机验证；依赖宿主内部插槽、标准 hooks 与官方 `agent-team` 条目结构，未来 DSH 升级可能需要跟进。
- 当前宿主中上游已有的 `remote.session.modelCatalog is not a function` 控制台警告仍可能存在；它只影响提供方可用性徽标的数据来源，不影响模型切换、等级外显与团队协作入口。
- 官方 `agent-team` 能力未启用或所在会话为子代理会话时，底栏团队条目会自动隐藏或保持禁用，不会出现无效开关。

## 致谢与来源声明

- **上游项目**：[dsh-t3-model-picker](https://github.com/yusufameri/dsh-t3-model-picker)，作者 [yusufameri](https://github.com/yusufameri)，许可证 MIT，Copyright (c) 2026 yusufameri。本仓库保留其 LICENSE 与原始版权声明，并在其 1.1.0 版本基础上修改。
- **更上游的交互设计**：上游选择器移植自 [T3 Code](https://github.com/pingdotgg/t3code) 的 `ProviderModelPicker`（作者 pingdotgg 及贡献者，MIT）。Provider rail、分组搜索、收藏、跳转快捷键与整体卡片形态均源自该项目，感谢原作者。
- **本次增强**：由 [Darli Ding](https://github.com/DingLiPlus) 完成推理等级外显、官方团队协作入口恢复、底栏对齐与配色、焦点/子页交互与组件测试。

任何问题请先确认是否在上游最新版已修复；若为本增强版引入的问题，欢迎在本仓库提交 Issue。

## License

[MIT](./LICENSE)
