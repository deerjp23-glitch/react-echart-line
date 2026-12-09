import React, { useEffect, useState } from 'react';
import type { ECharts } from 'echarts';
import type EChartsReactCore from 'echarts-for-react/lib/core';
import ReactEchartsCore from 'echarts-for-react/lib/core';
import type { Opts } from 'echarts-for-react/lib/types';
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
import {
  BarChart,
  EffectScatterChart,
  GraphChart,
  HeatmapChart,
  LineChart,
  LinesChart,
  PieChart,
  ScatterChart,
} from 'echarts/charts';
import type {
  BrushComponentOption,
  DatasetComponentOption,
  DataZoomComponentOption,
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
import {
  BrushComponent,
  DatasetComponent,
  DataZoomComponent,
  GeoComponent,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  MarkPointComponent,
  SingleAxisComponent,
  TimelineComponent,
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  TransformComponent,
} from 'echarts/components';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([
  BarChart,
  EffectScatterChart,
  GraphChart,
  HeatmapChart,
  LineChart,
  LinesChart,
  PieChart,
  ScatterChart,
  BrushComponent,
  DatasetComponent,
  DataZoomComponent,
  GeoComponent,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  MarkPointComponent,
  SingleAxisComponent,
  TimelineComponent,
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  TransformComponent,
  CanvasRenderer,
]);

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

export interface StandaloneReactEChartsProps {
  option: ECOption;
  opts?: Opts;
  style?: React.CSSProperties;
  className?: string;
  theme?: string;
  notMerge?: boolean;
  lazyUpdate?: boolean;
  loading?: boolean;
  onEvents?: Record<string, (...args: any[]) => void>;
  onChartReady?: (chart: ECharts) => void;
  onBrushEnd?: (startTime: number, endTime: number) => void;
}

type BrushEndEvent = {
  areas?: Array<{
    coordRanges?: Array<Array<number | string | Date>>;
  }>;
};

const toTimestamp = (value: number | string | Date) => {
  if (value instanceof Date) {
    return value.getTime();
  }
  return typeof value === 'number' ? value : new Date(value).getTime();
};

export const clearChartBrush = (chart: ECharts) => {
  chart.dispatchAction({ type: 'brush', areas: [] });
};

const StandaloneReactECharts = React.forwardRef<EChartsReactCore, StandaloneReactEChartsProps>(
  (
    {
      option,
      opts = {},
      style,
      className,
      theme,
      notMerge = false,
      lazyUpdate = false,
      loading = false,
      onEvents,
      onChartReady,
      onBrushEnd,
    },
    ref,
  ) => {
    const [chart, setChart] = useState<ECharts>();

    useEffect(() => {
      if (!chart || !onBrushEnd) {
        return undefined;
      }

      const handleBrushEnd = (params: BrushEndEvent) => {
        const range = params.areas?.[0]?.coordRanges?.[0];
        if (range?.length === 2) {
          onBrushEnd(toTimestamp(range[0]), toTimestamp(range[1]));
        }
      };

      chart.dispatchAction({
        type: 'takeGlobalCursor',
        key: 'brush',
        brushOption: { brushType: 'lineX', brushMode: 'single' },
      });
      chart.on('brushEnd', handleBrushEnd);

      return () => {
        chart.off('brushEnd', handleBrushEnd);
        chart.dispatchAction({ type: 'takeGlobalCursor' });
      };
    }, [chart, onBrushEnd]);

    useEffect(() => {
      if (!chart) {
        return;
      }
      if (loading) {
        chart.showLoading('default', { showSpinner: false });
      } else {
        chart.hideLoading();
      }
    }, [chart, loading]);

    const handleChartReady = (instance: ECharts) => {
      setChart(instance);
      onChartReady?.(instance);
    };

    return (
      <ReactEchartsCore
        ref={ref}
        echarts={echarts}
        option={option}
        opts={opts}
        theme={theme}
        notMerge={notMerge}
        lazyUpdate={lazyUpdate}
        onChartReady={handleChartReady}
        onEvents={onEvents}
        className={className}
        style={style}
      />
    );
  },
);

StandaloneReactECharts.displayName = 'StandaloneReactECharts';

export default StandaloneReactECharts;
