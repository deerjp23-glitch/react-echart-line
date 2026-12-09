export { BrushMenu } from './components/BrushMenu';
export type { BrushMenuProps } from './components/BrushMenu';
export { default, ReactECharts } from './components/ReactECharts';
export { StatusOverlay } from './components/StatusOverlay';
export type { StatusOverlayProps } from './components/StatusOverlay';
export { CHART_COLORS } from './option/colors';
export { getDataZoom, SHOW_DATAZOOM_CATEGORIES_COUNT } from './option/dataZoom';
export { createDefaultOption } from './option/defaultOption';
export { mergeOption } from './option/merge';
export { darkPalette, lightPalette, resolvePalette } from './option/theme';
export type { ThemePalette } from './option/theme';
export { createTimeAxis, timeAxis } from './option/timeAxis';
export type { TimeAxisOption, TimeAxisOptions } from './option/timeAxis';
export type {
  BrushMenuItem,
  BuiltinTheme,
  ChartOpts,
  ChartTheme,
  ECOption,
  ReactEChartsHandle,
  ReactEChartsProps,
} from './types';
export type { BrushEndParams } from './utils/brush';
export { clearChartBrush, parseBrushRange } from './utils/brush';
export { prettifyOption } from './utils/prettify';
