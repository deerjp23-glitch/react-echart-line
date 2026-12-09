# 翻新决策记录（已确认）

本文件记录已锁定的决策与实现约束。与 `REFACTOR_PLAN.md` 冲突时以本文件为准。

## 版本基线（已核实，2026-12）

| 包 | 版本 | 备注 |
|---|---|---|
| react | 19.3.1 | 19 起 `ref` 可作为普通 prop，不再需要 `forwardRef` |
| echarts | 6.1.0 | 6.1.0 修复 GHSA-fgmj-fm8m-jvvx |
| vite | 8.4.1 | 要求 Node ^20.19 \|\| >=22.12；已改用 Rolldown + Oxc |
| vitest | 5.1.2 | 4.x 线有多个已披露 advisory |
| typescript | 7.0.2 | |
| @testing-library/react | 16.3.3 | |

依赖关系：`react`、`echarts` 均为 peerDependency（react ^19、echarts ^6），避免双实例。

## 决策清单

| # | 议题 | 决策 |
|---|---|---|
| 1 | 默认 option | **继续默认注入**（45/45 调用点隐式依赖） |
| 2 | `needPrettify` | **保留默认值 true**，语义按第 3 节重写 |
| 3 | 主题 | **保留传入**（`theme` prop）；包内不读 `localStorage`，由宿主读取后传入 |
| 4 | 框选菜单 | 提供**插槽 + 默认菜单**；默认菜单由调用方传入配置数组驱动 |
| 5 | `assets/` | **随包发布**，走子路径导出，主入口不 import（保证 tree-shaking） |
| 6 | `customECharts` | **继续导出**已注册好的 echarts 实例 |
| 7 | 绕过组件的 4 个文件 | **不在本次范围**（WorldMap、StatisticsMapCN、ChinaMap、IpImageContent/Map） |
| 8 | React / ECharts 版本 | **用最新**，不迁就旧项目的 React 17 + echarts 5 |
| 9 | 视觉观感 | **不要求与旧版一致**，接受 ECharts 6 默认主题与布局 |
| 10 | option 合并规则 | **顶层浅合并 + 数组整体替换**（用户 option 覆盖默认），不做深度合并 |
| 11 | `isRefreshPage` | 替换为 `onBrushMenuVisibleChange?: (visible: boolean) => void`，宿主自行调用 `refreshFlagFn` |
| 12 | 默认菜单形态 | `brushMenu?: Array<{ key; label; disabled?; hidden? }>` + `onBrushMenuClick(key)`；`brushMenuChildren` 插槽优先；**内联样式、不依赖 antd**，可由 `menuClassName` / `menuStyle` 覆盖；位置沿用旧偏移逻辑但参数化 |
| 13 | `opts` | **保留 `opts` 这个名字**（39 处调用点在用），自定义类型覆盖 height/width/renderer/devicePixelRatio/locale |
| 14 | props 命名 | **不兼容旧名**，统一规范命名 + 提供迁移说明 |
| 15 | 生命周期 | **放弃 `echarts-for-react`**（3.0.1 已停更、class 组件），自己用 `echarts/core` 管 init/setOption/resize/dispose，resize 用 ResizeObserver |
| 16 | 测试 | Vitest 5 + RTL 16 + jsdom，ECharts 用 SVG renderer（不引入 `canvas` 原生依赖） |
| 17 | prettify 范围 | **全量规整**（不只尾部）：整个数组里所有无效值规整为 `null`，0 一律保留 |
| 18 | 上游 0 填充 | **不在本组件职责范围**。只规整无效值，不提供"声明哪些 0 属于缺失"的数据层工具函数 |
| 19 | 发布目标 | **公开 npm**。候选包名 `react-echarts-line`、`@fpc/react-echarts` 在 registry 上均未被占用（404） |
| 20 | demo | 附带 `demo/`，用**写死数据**演示核心能力；不随包发布 |
| 21 | 包管理器 | **pnpm**（`packageManager: pnpm@12.21.0`），锁文件为 `pnpm-lock.yaml`；脚本内部不写死 `npm run` |

## prettify 语义（现有实现与需求相反，必须重写）

需求：**无数据就是无数据，不能被渲染成 0**。流量为 0 与未统计到/掉线是两件事。

现有实现（`legacy/index.tsx:696-760`）逐分支核对：

| 数据形式 | 现有行为 | 是否符合需求 |
|---|---|---|
| `[time, value]` 数组 | `value !== 0 && !value` → null；遇 0 停止 | ✅ |
| `{ value: [time, value] }` | `!value[1]` → null，**无 `!== 0` 保护** | ❌ 真实 0 被抹成 null |
| `{ value: number }` | `!value` → null | ❌ 同上 |
| 纯数字 `number` | `point = null` 只改局部变量 | ❌ 完全不生效 |

注释（"查找最后一个不为 0 的点，这个点以后的点全部置为 null"）与数组分支实现相反，三者互相矛盾。

**新实现规则：**

- 只把**无效值**（`undefined` / `''` / `NaN` / `null`）规整为 `null`
- **0 必须保留**
- `null` 是 ECharts 原生断点语义，规整为 null 即为所需效果
- 范围：全量扫描（不只尾部）
- 只处理 `type: 'line'` 的 series
- 不修改调用方传入的数据：需要改动时克隆，**无变化时返回原引用**（保持引用稳定，避免下游 `useMemo` 失效）

## 默认 option 的取舍

**保留（功能性）**

- `CHART_COLORS` 作为默认 `color`（同时是 5 个文件 import 的公开导出，必须与默认一致）
- `timeAxis`：`type:'time'`、`splitNumber`、`minInterval`、`HH:mm`↔`MM-DD` formatter、隐藏 axisLine/axisTick（15 个文件依赖，含 `timeAxis.axisLabel.formatter` 深层访问）
- tooltip：`trigger:'axis'`、`confine`、`transitionDuration:0`、`hideDelay:0`（实时刷新不抖）
- `animation: false`（实时刷新性能）、`toolbox.show: false`、`legend.type: 'scroll'`
- 主题色板（light/dark）仍作用于 title / axis / legend 颜色，由 `theme` prop 驱动

**去掉**

- 写死的字体、tooltip 白底 + 阴影 → 交给 ECharts 6 主题
- `timeAxis` 尾部补 4 个空格的 hack → v6 默认防轴标签溢出（做成默认关闭的可选开关）
- 默认**双 yAxis** → 改单轴
- 默认**开启 brush**（`geoIndex:0` / `transformable:false` / `toolbox:['lineX']`）→ 仅在传了 `onBrushEnd` / 菜单时注入
- 不需要 `echarts/theme/v5` 兼容层

## 实现中确认的细节

- 启用框选（传入 `onBrushEnd` / `brushMenu` / `brushMenuChildren`）时，**必须向 option 注入 `brush` 组件配置**（`xAxisIndex: 'all'`、`brushType: 'lineX'`、`transformable: false`、`throttleType` / `throttleDelay`），否则 `takeGlobalCursor` 没有可激活的框选、`brushEnd` 永不触发。未启用时不注入，用户显式传入的 `brush` 优先。
- `getDataZoom` 的 `startValue` / `endValue` 按**分类轴下标**计算，用于时间轴会导致可视范围错误（已在 README 标注）。
- 默认入口使用 Canvas 渲染器；组件测试通过 mock `echarts/core` 验证生命周期与事件清理。

## 待验证 / 待确认

- [ ] v6 的 `LegendComponent` 是否自带 `type:'scroll'`（旧代码为此 import 了三个 `echarts/lib/component/legend/*` 内部模块）。用测试验证；若仍需额外注册，走公开入口。
- [ ] 最终包名（候选均未被占用）与 license（暂定 MIT）。
- [ ] `assets/encode.js`（地图 JSON 编码工具）与 `CodeToCountry.json`（0 引用）是否随包保留。
- [ ] npm 发布由用户执行（需要其账号凭证），本仓库只提供发布前校验脚本。
