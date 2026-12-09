import type { ECOption } from '../types';
import { CHART_COLORS } from './colors';
import { resolvePalette } from './theme';

/**
 * 生成默认配置（纯函数，仅依赖传入的主题）。
 * 不访问 `window` / `localStorage`。
 */
export const createDefaultOption = (theme?: string): ECOption => {
  const palette = resolvePalette(theme);

  return {
    grid: {
      containLabel: true,
      left: 10,
      right: 10,
      top: 10,
      bottom: 30,
    },
    color: CHART_COLORS,
    title: {
      textStyle: {
        fontSize: 14,
        fontWeight: 'normal',
        color: palette.titleColor,
      },
    },
    xAxis: {
      splitLine: { show: true, lineStyle: { color: palette.lineColor } },
      axisTick: { show: false },
      axisLine: { show: true, lineStyle: { color: palette.lineColor } },
      axisLabel: { color: palette.axisLabelColor, fontSize: 12 },
    },
    yAxis: {
      minInterval: 1,
      splitLine: { show: true, lineStyle: { color: palette.lineColor } },
      axisTick: { show: false },
      axisLine: { show: true, lineStyle: { color: palette.lineColor } },
      axisLabel: { color: palette.axisLabelColor, fontSize: 12 },
      nameTextStyle: { color: palette.axisLabelColor },
    },
    toolbox: { show: false, right: 20 },
    tooltip: {
      transitionDuration: 0,
      hideDelay: 0,
      trigger: 'axis',
      confine: true,
      axisPointer: {
        lineStyle: { color: '#cccccc', type: 'dashed' },
        crossStyle: { color: '#e8e8e8' },
        shadowStyle: { color: 'rgba(150,150,150,0.1)' },
      },
    },
    legend: {
      show: true,
      bottom: 0,
      type: 'scroll',
      textStyle: { color: palette.legendTextColor },
      inactiveColor: palette.legendInactiveColor,
    },
    animation: false,
  };
};
