# react-echarts-line

React ECharts 组件：默认配置、主题、框选菜单、空态与加载态。零宿主应用依赖，不依赖 `echarts-for-react`。

## 安装

```bash
pnpm add react-echarts-line echarts react react-dom
```

`react`（^19）与 `echarts`（^6）是 peer dependency。

## 最小用法

```tsx
import { ReactECharts, type ECOption } from 'react-echarts-line';

const option: ECOption = {
  xAxis: { type: 'category', data: ['A', 'B', 'C'] },
  yAxis: { type: 'value' },
  series: [{ type: 'line', data: [1, 0, 3] }],
};

<ReactECharts option={option} theme="light" />;
```

默认入口已注册常用图表、组件与 Canvas 渲染器，并导出 `customECharts`。

## 两个入口

| 入口 | 说明 |
|---|---|
| `react-echarts-line` | 已注册 ECharts 模块，开箱即用；导出 `customECharts` |
| `react-echarts-line/core` | 不注册任何模块，由消费者自行 `echarts.use([...])` |

地图数据通过子路径导出，主入口不会引入它们：

```ts
import chinaMap from 'react-echarts-line/assets/china.json';
import { customECharts } from 'react-echarts-line';

customECharts.registerMap('china', chinaMap);
```

## Props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| `option` | `ECOption` | — | 必填；与默认配置做**顶层浅合并**，数组整体替换 |
| `opts` | `ChartOpts` | — | `width` / `height` 作为容器 CSS 尺寸；`renderer` / `devicePixelRatio` / `locale` 透传给 `echarts.init`（仅初始化时生效） |
| `theme` | `'light' \| 'dark' \| string` | — | 内置色板；其他字符串作为 ECharts 已注册主题名（变化时重新初始化） |
| `notMerge` / `lazyUpdate` | `boolean` | `false` | 透传 `setOption` |
| `loading` | `boolean` | `false` | 加载态，**不销毁实例** |
| `loadingRender` | `ReactNode` | — | 提供后改用覆盖层，不调用 ECharts 内置 loading |
| `emptyRender` | `ReactNode` | `暂无数据` | 空数据覆盖层 |
| `needPrettify` | `boolean` | `true` | 规整折线 series 中的无效值为 `null`（保留 0） |
| `needDefaultOption` | `boolean` | `true` | 是否注入默认配置 |
| `onChartReady` | `(chart) => void` | — | 实例就绪回调 |
| `onEvents` | `Record<string, fn>` | — | 事件绑定，卸载时自动 `off` |
| `onBrushEnd` | `(start, end) => void` | — | 框选时间范围；范围无效时不触发 |
| `brushMenu` | `BrushMenuItem[]` | — | 默认框选菜单（内联样式，不依赖 UI 库） |
| `onBrushMenuClick` | `(key) => void` | — | 默认菜单点击回调 |
| `brushMenuChildren` | `ReactNode` | — | 自定义菜单插槽，优先于 `brushMenu` |
| `onBrushMenuVisibleChange` | `(visible) => void` | — | 菜单显示/隐藏通知 |
| `menuClassName` / `menuStyle` | — | — | 覆盖默认菜单样式 |
| `style` / `className` | — | — | 作用在外层容器 |
| `ref` | `Ref<ReactEChartsHandle>` | — | `{ getInstance, hideMenu, clearBrush, resize }` |

## 数据规整（needPrettify）

只处理 `type: 'line'` 且 `data` 为数组的 series，全量扫描：

- 无效值（`undefined` / `''` / `NaN` / `Infinity` / 稀疏空洞）规整为 `null`，在图中形成断点
- **真实 0 一律保留**——流量为 0 与未统计到是两件事
- 不修改传入的数据：需要改动时克隆，无变化时返回原引用

## 其他导出

`CHART_COLORS`、`timeAxis` / `createTimeAxis`、`getDataZoom` / `SHOW_DATAZOOM_CATEGORIES_COUNT`（`startValue` / `endValue` 按**分类轴下标**计算，用于时间轴会导致可视范围错误）、`createDefaultOption`、`mergeOption`、`prettifyOption`、`clearChartBrush`、`parseBrushRange`、`lightPalette` / `darkPalette` / `resolvePalette`、`BrushMenu`、`StatusOverlay`。

注意：只要 `option.dataZoom` 里包含未禁用的 `type: 'inside'`，ECharts 就会拦截图表区域内的滚轮事件（`preventDefault`），**页面滚动会失效**；`zoomOnMouseWheel: false` / `moveOnMouseWheel: false` 只能关掉图表自身的缩放与平移，拦不住这一步。需要页面能滚动时，不要传 `inside`，或给它加 `disabled: true`。

## SSR

组件不在模块加载时访问 `window` / `localStorage`；ECharts 初始化发生在 effect 中，SSR 阶段只渲染容器。服务端渲染时图表区域为空。

## 从旧组件迁移

| 旧 | 新 |
|---|---|
| `onChartReadyCallback` | `onChartReady` |
| `isRefreshPage` + `dispatch` / `refreshFlagFn` | `onBrushMenuVisibleChange`，宿主自行控制刷新 |
| `brushMenuChildren`（antd Menu） | `brushMenu` 数组 + `onBrushMenuClick`，或保留插槽 |
| `theme`（来自 connect + localStorage） | 显式传入 `theme` |
| `onClick` | 已移除（原组件无调用点） |
| `opts`（echarts-for-react `Opts`） | `ChartOpts`（`height` / `width` 作为 CSS 尺寸） |
| `ref`（wrapper 实例） | `ReactEChartsHandle` |

行为变化：

- 默认配置由"两次 `setOption` 深度合并"改为**顶层浅合并 + 数组整体替换**
- 默认不再注入双 `yAxis`，不再默认开启 brush
- prettify 修正：旧实现会把对象形式（`{ value: [time, 0] }` / `{ value: 0 }`）的真实 0 抹成 `null`，新实现保留 0
- `timeAxis` 不再默认在标签尾部补空格（ECharts 6 已防止轴标签溢出），需要时用 `createTimeAxis({ padLabel: true })`

## 开发

```bash
pnpm typecheck      # 类型检查
pnpm test           # 单元测试
pnpm build          # 构建 ESM / CJS / .d.ts
pnpm demo           # 启动 demo（写死数据）
```
