# 阶段一产出：调用点清单与能力处置建议

扫描对象：`/Volumes/970pro-1tb1/workspace/fpc-server/fpc-manager-web`（只读）
扫描范围：`src/**` 全量；方法为 import 关系检索 + JSX 属性扫描脚本。
工作区的 `index.tsx` / `standalone.tsx` 与原项目同名文件 `diff` 一致，现状描述可信。

## 1. 运行环境与依赖版本

| 包 | 版本 |
|---|---|
| react / react-dom | ^17.0.0 |
| echarts | ^5.2.0 |
| echarts-for-react | ^3.0.1 |
| moment / moment-timezone | ^2.25.3 / ^0.5.31 |
| ahooks | ^3.7.1 |
| umi | ^3.5.20 |
| typescript | ^4.3.5 |
| browserslist | >1%、last 2 versions、not ie <= 10 |

- `config/` 下未发现 `ssr` 配置 → **当前无 SSR 场景**。
- `node_modules` 未安装，实际解析版本可能高于声明下限（无 lockfile 校验）。
- `echarts-for-react` 的 `lib/core`、`lib/types` 被 6 个文件直接引用（含本组件）。

## 2. 调用点规模

- **45 处** `<ReactECharts` 调用点，分布在 **41 个文件**；其中 1 处整体被注释（`pages/app/analysis/components/NetworkFlowMetric/index.tsx:124`）。
- 3 个二次封装：`components/TimeAxisChart`（含 `CompareChart`）、`components/TimeHistogramChart`、`components/WorldMap`（WorldMap 不用本组件，只用 `customECharts`）。
- 二次封装再被约 21 个页面文件引用（第二跳）。

## 3. props 使用频次（45 处调用点）

| prop | 次数 | 备注 |
|---|---|---|
| option | 45 | 100% |
| opts | 39 | 多数传 `{ height: n }` |
| style | 20 | |
| needPrettify | 13 | 绝大多数显式传 `false` |
| loading | 12 | |
| onBrushEnd | 12 | 其中 1 处已注释（TerminalAnalysis/TrendChart:72） |
| ref | 10 | 至少 6 处只为调用 `hideMenu()` |
| notMerge | 9 | |
| brushMenuChildren | 8 | 其中 1 处已注释（同上 :73） |
| onChartReadyCallback | 3 | |
| onEvents | 3 | |
| isRefreshPage | 3 | 上游用 `stopRefreshPageFlag(pathname)` 计算 |
| key | 3 | 调用方自己加 key 强制重建 |

**零使用**：`theme`、`className`、`needDefaultOption`、`onClick`、`lazyUpdate`。

关键结论：

1. `needDefaultOption` 从无人传 → **45/45 全部运行在 defaultOptions 生效的模式下**，默认 option 是隐式契约，不能默认关掉。
2. `theme` 从无人传 → 全部依赖 `connect` 注入 + 模块加载时读 `localStorage`；翻新后若不提供显式入口，41 个文件会全部掉主题。
3. `onClick` 无人使用 → 可删；但它同时承担"点击图表弹出框选菜单"的定位逻辑，删前需确认菜单是否还要。
4. `lazyUpdate` 无人使用（旧组件硬编码 `false`）。

## 4. 具名导出使用情况

| 导出 | 使用文件数 | 备注 |
|---|---|---|
| `ECOption`（type） | ~30 | 事实上的公共类型 |
| `timeAxis` | 15 | **存在深层访问**：`timeAxis.axisLabel.formatter`（TimeAxisChart/CompareChart:152）、`...timeAxis.axisLabel`（MultipleSourceLine:194）→ 内部结构属于公开契约 |
| `CHART_COLORS` | 5 | 含 `CHART_COLORS[index % length]` 用法 |
| `getDataZoom` | 3 | TapGraph、StatTap、CustomTemplatSliceGroup |
| `customECharts` | 1 | WorldMap 把它直接喂给 `echarts-for-react/lib/core` |
| `IReactEChartsProps` | 1 | TimeHistogramChart:46 用 `IReactEChartsProps['onBrushEnd']` 做索引访问 |
| `defaultOptions` | 0 | 仅 `utils/frame/ajax.ts` 有同名局部变量，无关 |
| `clearChartBrush` | 0 | 组件内部自用，无外部引用 |
| `SHOW_DATAZOOM_CATEGORIES_COUNT` | 0 | 无外部引用 |

## 5. 组件目录承担的额外职责（计划未覆盖）

- `assets/`：`china.json`(52KB)、`world.json`(146KB)、`newWorldCountries.json`(173KB)、`CodeToCountry.json`、`encode.js`，被 5 个地图页面**直接从组件目录 import**（StatisticsMapCN、ChinaMap、IpImageContent/Map、ConnectSourceMap、WorldMap）。
- 4 个文件绕过本组件直接使用 `echarts-for-react`：WorldMap、StatisticsMapCN、ChinaMap、IpImageContent/Map。
- `standalone.tsx` 已存在于原项目，但 **0 处引用**（纯草稿）。

## 6. 保留 / 改造 / 废弃建议

**必须保留（破坏即影响现有页面）**

| 能力 | 证据 |
|---|---|
| `ECOption` 类型导出 | ~30 文件 |
| `timeAxis` 及其 `axisLabel` 内部结构 | 15 文件，含深层属性访问 |
| `CHART_COLORS` | 5 文件 |
| `getDataZoom` | 3 文件 |
| `customECharts` | WorldMap（绕过组件直连 wrapper） |
| `option` / `opts` / `style` / `loading` / `notMerge` / `onEvents` / `onChartReadyCallback` | 3–45 处 |
| `needPrettify` 语义与默认值 | 13 处显式传 `false`，其余依赖默认 `true` |
| 框选三件套 `onBrushEnd` + `brushMenuChildren` + `ref.hideMenu()` | 11 / 7 / 6 处 |
| 默认 option 注入 | 45/45 隐式依赖 |

**需要改造**

| 能力 | 现状 | 方向 |
|---|---|---|
| 主题 | 0 处显式传，全靠 connect + localStorage | 必须提供显式入口（prop 或 Provider），并给出 41 个文件的迁移方式 |
| `isRefreshPage` + `refreshFlagFn` | 3 处调用点，上游 `stopRefreshPageFlag` | 改为回调/受控，去掉 umi dispatch |
| 空态 / loading 默认 UI | `EChartsMessage`（默认样式） | 确认是否提供默认实现，或全部交给消费者 |
| `ref` 语义 | 10 处 ref，≥6 处只调 `hideMenu()` | 明确暴露 ECharts 实例 + `hideMenu` 等方法 |
| `assets/` 地图数据 | 5 个页面从组件目录 import | 决定随包发布、拆独立资源包，还是留在宿主 |

**可以废弃 / 删除**

| 能力 | 依据 |
|---|---|
| `onClick` prop | 0 处使用（注意菜单定位副作用） |
| `lazyUpdate` prop | 0 处使用 |
| `needDefaultOption` 开关 | 0 处使用（但默认行为必须保留） |
| `defaultOptions` / `clearChartBrush` / `SHOW_DATAZOOM_CATEGORIES_COUNT` 的**导出** | 0 处外部引用；`clearChartBrush` 组件内部仍需要 |

## 7. 仍需确认的问题

1. 45/45 依赖默认 option：新包是否继续**默认注入**？若改成显式 opt-in，需要一次性改 41 个文件。
2. `needPrettify` 默认 `true` 且被 6 处依赖：保留默认 `true`，还是做成显式工具函数（默认不改数据）？
3. 主题全部隐式：迁移时逐个页面加 `theme` prop，还是新包提供全局默认 / Provider？
4. 框选菜单：7 处 `brushMenuChildren` + 6 处 `hideMenu()` + 3 处 `isRefreshPage`，位置由组件内部计算。新 API 是"插槽 + 组件算位置"，还是"只给回调、位置交给消费者"？
5. `assets/` 地图 JSON（约 370KB）是否随包发布？
6. `customECharts` 是否继续导出"已注册好的 echarts 实例"？若改为消费者自行注册，WorldMap 这类绕过组件的用法要一并改造。
7. 绕过组件直接用 `echarts-for-react` 的 4 个文件是否纳入本次翻新范围？
8. React 17 是硬约束吗？新包能否要求 React 18+（旧项目为 umi 3 + React 17）？
9. ECharts peer 范围定 `^5.2` 还是 `^5.5+`？

## 扫描局限

- `node_modules` 未安装，props 频次来自自写的 JSX 属性扫描器（未用 TS AST），已与针对性检索交叉核对；两处被注释的属性（TrendChart:72-73、NetworkFlowMetric:124）已单独标注。
- 未验证运行时行为，仅静态分析；`opts` 的具体取值（height/renderer 等）未逐一枚举。
