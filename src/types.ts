import type * as React from 'react';
import type { ECharts } from 'echarts';
import type {
  BarSeriesOption,
  EffectScatterSeriesOption,
  GraphSeriesOption,
  HeatmapSeriesOption,
  LineSeriesOption,
  LinesSeriesOption,
  PieSeriesOption,
  ScatterSeriesOption,
} from 'echarts/charts';
import type {
  BrushComponentOption,
  DatasetComponentOption,
  DataZoomComponentOption,
  GeoComponentOption,
  GridComponentOption,
  LegendComponentOption,
  MarkAreaComponentOption,
  MarkLineComponentOption,
  MarkPointComponentOption,
  SingleAxisComponentOption,
  TimelineComponentOption,
  TitleComponentOption,
  ToolboxComponentOption,
  TooltipComponentOption,
} from 'echarts/components';
import type * as echarts from 'echarts/core';

/** 组件支持的 ECharts option 类型（覆盖 `src/index.ts` 中注册的图表与组件） */
export type ECOption = echarts.ComposeOption<
  | BarSeriesOption
  | EffectScatterSeriesOption
  | GraphSeriesOption
  | HeatmapSeriesOption
  | LineSeriesOption
  | LinesSeriesOption
  | PieSeriesOption
  | ScatterSeriesOption
  | BrushComponentOption
  | DatasetComponentOption
  | DataZoomComponentOption
  | GeoComponentOption
  | GridComponentOption
  | LegendComponentOption
  | MarkAreaComponentOption
  | MarkLineComponentOption
  | MarkPointComponentOption
  | SingleAxisComponentOption
  | TimelineComponentOption
  | TitleComponentOption
  | ToolboxComponentOption
  | TooltipComponentOption
>;

/**
 * 初始化参数。
 *
 * `width` / `height` 作为 CSS 尺寸作用在图表容器上（与旧组件 `opts.height` 的用法一致），
 * 其余字段透传给 `echarts.init`。
 */
export interface ChartOpts {
  width?: number | string;
  height?: number | string;
  renderer?: 'canvas' | 'svg';
  devicePixelRatio?: number;
  locale?: string;
}

/** 内置主题；传入其他字符串则按 ECharts 已注册主题名处理 */
export type BuiltinTheme = 'light' | 'dark';
export type ChartTheme = BuiltinTheme | (string & {});

/** 默认框选菜单项 */
export interface BrushMenuItem {
  key: string;
  label: React.ReactNode;
  disabled?: boolean;
  hidden?: boolean;
}

/** 组件通过 ref 暴露的方法 */
export interface ReactEChartsHandle {
  /** 获取底层 ECharts 实例（未就绪时为 undefined） */
  getInstance(): ECharts | undefined;
  /** 隐藏框选菜单 */
  hideMenu(): void;
  /** 清除当前框选区域 */
  clearBrush(): void;
  /** 手动触发 resize */
  resize(): void;
}

export interface ReactEChartsProps {
  /** 图表配置；与默认配置做顶层浅合并，数组整体替换 */
  option: ECOption;
  opts?: ChartOpts;
  /** 作用在外层容器上 */
  style?: React.CSSProperties;
  className?: string;
  /** 主题：`light` / `dark` 使用内置色板；其他字符串作为 ECharts 主题名 */
  theme?: ChartTheme;
  notMerge?: boolean;
  lazyUpdate?: boolean;
  /** 加载态：不销毁实例 */
  loading?: boolean;
  /** 是否规整 series 中的无效值为 null（保留 0），默认 true */
  needPrettify?: boolean;
  /** 是否注入默认配置，默认 true */
  needDefaultOption?: boolean;
  onChartReady?: (chart: ECharts) => void;
  onEvents?: Record<string, (...args: any[]) => void>;
  /** 框选结束回调；范围无效时不触发 */
  onBrushEnd?: (startTime: number, endTime: number) => void;
  /** 默认框选菜单配置 */
  brushMenu?: BrushMenuItem[];
  onBrushMenuClick?: (key: string) => void;
  /** 自定义框选菜单插槽，优先于 `brushMenu` */
  brushMenuChildren?: React.ReactNode;
  /** 菜单显示/隐藏变化通知，替代旧的 `isRefreshPage` */
  onBrushMenuVisibleChange?: (visible: boolean) => void;
  menuClassName?: string;
  menuStyle?: React.CSSProperties;
  /** 空数据覆盖层；不传则使用内置默认文案 */
  emptyRender?: React.ReactNode;
  /** 加载态覆盖层；不传则使用 ECharts 内置 loading */
  loadingRender?: React.ReactNode;
  ref?: React.Ref<ReactEChartsHandle>;
}
