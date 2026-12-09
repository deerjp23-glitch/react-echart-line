import type { EChartsOption } from 'echarts';

export type TimeAxisOption = NonNullable<EChartsOption['xAxis']>;

export interface TimeAxisOptions {
  /**
   * 是否在标签文本尾部补空格以避免显示不全。
   * ECharts 6 默认已防止轴标签溢出，默认关闭。
   */
  padLabel?: boolean;
}

const pad = (text: string) => (text.length > 0 ? `${text}    ` : text);

const formatTime = (value: string | number) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  if (hours === '00' && minutes === '00') {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${month}-${day}`;
  }
  return `${hours}:${minutes}`;
};

/** 生成时间轴配置 */
export const createTimeAxis = (options: TimeAxisOptions = {}): TimeAxisOption => {
  const { padLabel = false } = options;
  return {
    type: 'time',
    splitNumber: 8,
    minInterval: 60 * 1000,
    axisLabel: {
      showMaxLabel: false,
      showMinLabel: false,
      hideOverlap: true,
      formatter: (value: string | number) => {
        const text = formatTime(value);
        return padLabel ? pad(text) : text;
      },
    },
    axisLine: { show: false },
    axisTick: { show: false },
  };
};

/** 默认时间轴配置（`padLabel` 关闭） */
export const timeAxis: TimeAxisOption = createTimeAxis();
