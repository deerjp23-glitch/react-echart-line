# React ECharts 组件翻新计划（v2）

## 目标

把现有 ECharts React 封装整理为可独立开发、测试、发布到公开 npm 的组件库。零宿主应用依赖（不依赖 Umi、宿主状态管理、项目内 UI 组件）；使用者通过明确的 props 和公开导出配置、主题及交互。

已确认的决策见 `DECISIONS.md`，调用点证据见 `PHASE1_CALLSITES.md`；与本文件冲突时以 `DECISIONS.md` 为准。

## 技术基线

React 19.3（peer）、ECharts 6.1（peer）、Vite 8.4（库模式）、TypeScript 7.0、Vitest 5.1 + React Testing Library 16.3、ESLint。

## 目录结构

```
src/
  index.ts          公开入口：注册 ECharts 模块 + 导出 customECharts + re-export core
  core.ts           无注册入口：消费者自行 echarts.use()
  types.ts          ECOption、props、handle、opts 类型
  components/
    ReactECharts.tsx    组件本体
    BrushMenu.tsx       默认框选菜单（内联样式）
    StatusOverlay.tsx   空态 / 加载态覆盖层
  option/
    defaultOption.ts    createDefaultOption(theme) 纯函数
    merge.ts            顶层浅合并
    theme.ts            light / dark 色板
    timeAxis.ts         时间轴配置
    dataZoom.ts         getDataZoom
    colors.ts           CHART_COLORS
  utils/
    prettify.ts         无效值规整为 null（保留 0）
    brush.ts            框选时间解析、clearBrush
tests/               Vitest 用例
demo/                写死数据的演示应用（不发布）
assets/              地图 JSON（子路径导出）
legacy/              旧组件副本，仅供参考，不参与构建与发布
```

## 实施阶段

### 阶段一：调用点扫描（已完成）

产出 `PHASE1_CALLSITES.md`：45 处调用点 / 41 个文件、props 频次、具名导出使用情况、依赖版本。结论已折算进 `DECISIONS.md`。

### 阶段二：包骨架

1. `package.json`（name / exports / files / peerDependencies / scripts）、`tsconfig.json`、`tsconfig.build.json`、`vite.config.ts`、`vitest.config.ts`、ESLint 配置、`.npmignore` 或 `files` 白名单。
2. 双入口：`.`（已注册 ECharts 模块 + `customECharts`）与 `./core`（不注册，由消费者按需 `echarts.use()`）。
3. `./assets/*` 子路径导出，主入口不 import 地图 JSON。
4. 产物：ESM + CJS + `.d.ts`（由 `tsc` 生成，避免额外插件依赖）。
5. 发布前校验脚本：类型检查、lint、测试、构建、`pnpm pack` 内容检查。

### 阶段三：核心实现

1. 用 `echarts/core` 自行管理 init / setOption / resize / dispose；ResizeObserver 驱动 resize；卸载时解除事件并释放实例。
2. ECharts 模块注册集中在 `src/index.ts`，`core` 入口不注册。
3. 默认 option 由 `createDefaultOption(theme)` 纯函数生成；不在模块顶层访问 `window` / `localStorage`。
4. option 更新：顶层浅合并 + 数组整体替换；`notMerge` / `lazyUpdate` 透传。
5. 加载态与空态：**不销毁实例**，用覆盖层或 `showLoading` 表达；提供 `emptyRender` / `loadingRender` 插槽。
6. 事件监听完整维护生命周期：props 变化时更新监听器，卸载时 `off`。
7. React 19：`ref` 作为普通 prop，`useImperativeHandle` 暴露 `{ getInstance, hideMenu, clearBrush, resize }`。

### 阶段四：能力迁移

1. `prettify` 按 `DECISIONS.md` 第 3 节重写：全量规整无效值为 `null`，保留 0，只处理 line，不改入参（无变化时返回原引用）。
2. 迁移 `CHART_COLORS`、`timeAxis`、`getDataZoom`、`SHOW_DATAZOOM_CATEGORIES_COUNT`、`clearChartBrush`（后两者无外部引用，作为工具导出）。
3. 框选：`onBrushEnd`（校验无效/缺失范围，无效则不回调）、`brushMenu` 默认菜单、`brushMenuChildren` 插槽、`onBrushMenuVisibleChange`、点击外部关闭并清除框选。
4. 空态判断覆盖 `series`（数组 / 单对象）与 `dataset`。

### 阶段五：测试、demo、文档与发布验收

1. 测试：渲染与 option 更新、`notMerge` / `lazyUpdate`、主题切换不依赖 `localStorage`、加载与空态、框选回调与无效范围、事件清理与实例释放、入参未被修改、prettify 各数据形式（尤其 0 必须保留）。
2. `demo/`：写死数据演示默认 option、主题切换、加载/空态、框选 + 默认菜单、`timeAxis`、prettify 效果。
3. README：安装、最小用法、props/API、ECharts 模块注册范围、SSR 注意事项、版本兼容、从旧组件迁移的对照表。
4. 发布验收：`pnpm pack` 内容检查（不含 tests / demo / legacy）、独立消费者安装构建产物验证 ESM 与类型。

## 完成标准

- 包不依赖 Umi、宿主状态或项目内 UI 组件；不依赖 `echarts-for-react`。
- 消费者只使用公开入口，不需要导入 `echarts-for-react/lib/*` 或 `echarts/lib/*`。
- `pnpm build` 产出 ESM / CJS / `.d.ts`；类型检查、lint、测试通过。
- 组件不在模块加载时访问 `window` / `localStorage`；不原地修改消费者传入的 option 与数据。
- 主题、加载、空态、option 更新、框选、实例清理、prettify（0 保留）均有测试保障。
- `demo/` 可本地启动并演示核心能力。

## 待确认

- 最终包名与 license。
- `assets/encode.js` 与 `CodeToCountry.json` 是否随包保留。
