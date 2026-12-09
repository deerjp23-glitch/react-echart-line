import type { ECharts } from 'echarts';

export interface BrushEndParams {
  areas?: Array<{
    coordRanges?: Array<Array<number | string | Date>>;
    range?: number[];
  }>;
}

/** 清空框选状态 */
export const clearChartBrush = (chart: ECharts) => {
  chart.dispatchAction({ type: 'brush', areas: [] });
};

const toTimestamp = (value: number | string | Date): number => {
  if (value instanceof Date) {
    return value.getTime();
  }
  if (typeof value === 'number') {
    return value;
  }
  return new Date(value).getTime();
};

/**
 * 解析框选时间范围。
 * 范围缺失、长度不为 2 或时间无效时返回 null（此时不应触发 onBrushEnd）。
 */
export const parseBrushRange = (params: BrushEndParams): { start: number; end: number } | null => {
  const range = params.areas?.[0]?.coordRanges?.[0];
  if (!range || range.length !== 2) {
    return null;
  }
  const start = toTimestamp(range[0]);
  const end = toTimestamp(range[1]);
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return null;
  }
  return { start, end };
};
