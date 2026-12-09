import type { ECharts } from 'echarts';
import * as echarts from 'echarts/core';
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { createDefaultOption } from '../option/defaultOption';
import { mergeOption } from '../option/merge';
import type { ECOption, ReactEChartsProps } from '../types';
import type { BrushEndParams } from '../utils/brush';
import { clearChartBrush, parseBrushRange } from '../utils/brush';
import { prettifyOption } from '../utils/prettify';
import { BrushMenu } from './BrushMenu';
import { StatusOverlay } from './StatusOverlay';

/** 菜单靠近右边界时的判定宽度 */
const MENU_EDGE_X = 80;
/** 菜单超出右边界时向左回退的距离 */
const MENU_SHIFT_X = 100;
/** 菜单靠近下边界时的判定高度 */
const MENU_EDGE_Y = 200;

/** 启用框选时注入的 brush 组件配置 */
const BRUSH_OPTION: NonNullable<ECOption['brush']> = {
  xAxisIndex: 'all',
  brushType: 'lineX',
  transformable: false,
  throttleType: 'fixRate',
  throttleDelay: 300,
};

const isBuiltinTheme = (theme?: string) => theme === undefined || theme === 'light' || theme === 'dark';

const hasData = (option: ECOption): boolean => {
  const series = option.series as unknown;
  const seriesHas = Array.isArray(series)
    ? series.some((item: any) => Array.isArray(item?.data) && item.data.length > 0)
    : Boolean((series as any)?.data?.length);

  const dataset = option.dataset as unknown;
  const datasetHas = Array.isArray(dataset)
    ? dataset.some((item: any) => Array.isArray(item?.source) && item.source.length > 0)
    : Boolean((dataset as any)?.source?.length);

  return seriesHas || datasetHas;
};

export const ReactECharts = (props: ReactEChartsProps) => {
  const {
    option,
    opts,
    style,
    className,
    theme,
    notMerge = false,
    lazyUpdate = false,
    loading = false,
    needPrettify = true,
    needDefaultOption = true,
    onChartReady,
    onEvents,
    onBrushEnd,
    brushMenu,
    onBrushMenuClick,
    brushMenuChildren,
    onBrushMenuVisibleChange,
    menuClassName,
    menuStyle,
    emptyRender,
    loadingRender,
    ref,
  } = props;

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ECharts | undefined>(undefined);
  const [chart, setChart] = useState<ECharts | undefined>(undefined);
  const [menuPos, setMenuPos] = useState({ visible: false, left: 0, top: 0 });

  // 保存最新回调，避免因回调身份变化而反复重绑事件
  const callbacksRef = useRef({
    onChartReady,
    onBrushEnd,
    onBrushMenuClick,
    onBrushMenuVisibleChange,
  });
  useEffect(() => {
    callbacksRef.current = {
      onChartReady,
      onBrushEnd,
      onBrushMenuClick,
      onBrushMenuVisibleChange,
    };
  });

  const customTheme = isBuiltinTheme(theme) ? undefined : theme;

  // 初始化与销毁；仅在自定义主题名变化时重新初始化
  useEffect(() => {
    const element = canvasRef.current;
    if (!element) {
      return undefined;
    }

    const instance = echarts.init(element, customTheme, {
      renderer: opts?.renderer,
      devicePixelRatio: opts?.devicePixelRatio,
      locale: opts?.locale,
    });
    chartRef.current = instance;
    setChart(instance);
    callbacksRef.current.onChartReady?.(instance);

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => instance.resize());
      observer.observe(element);
    }

    return () => {
      observer?.disconnect();
      instance.dispose();
      chartRef.current = undefined;
      setChart(undefined);
    };
    // opts 仅在初始化时生效
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customTheme]);

  const brushEnabled = Boolean(onBrushEnd || brushMenu || brushMenuChildren);

  const mergedOption = useMemo(() => {
    const base = needDefaultOption ? createDefaultOption(theme) : undefined;
    let merged = base ? mergeOption(base, option) : option;
    if (brushEnabled) {
      // 启用框选时必须注入 brush 组件配置，否则 takeGlobalCursor 没有可激活的框选
      merged = { ...merged, brush: { ...BRUSH_OPTION, ...(option.brush ?? {}) } };
    }
    return needPrettify ? prettifyOption(merged) : merged;
  }, [option, needDefaultOption, needPrettify, theme, brushEnabled]);

  useEffect(() => {
    if (!chart) {
      return;
    }
    chart.setOption(mergedOption, { notMerge, lazyUpdate });
  }, [chart, mergedOption, notMerge, lazyUpdate]);

  useEffect(() => {
    if (!chart) {
      return;
    }
    if (loading && loadingRender === undefined) {
      chart.showLoading('default', { showSpinner: false });
    } else {
      chart.hideLoading();
    }
  }, [chart, loading, loadingRender]);

  useEffect(() => {
    if (!chart || !onEvents) {
      return undefined;
    }
    const entries = Object.entries(onEvents);
    for (const [name, handler] of entries) {
      chart.on(name, handler);
    }
    return () => {
      for (const [name, handler] of entries) {
        chart.off(name, handler);
      }
    };
  }, [chart, onEvents]);

  const hideMenu = useCallback(() => {
    setMenuPos((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, []);

  const showMenuAt = useCallback((offsetX: number, offsetY: number) => {
    const container = containerRef.current;
    const instance = chartRef.current;
    if (!container || !instance) {
      return;
    }
    if (!instance.containPixel('grid', [offsetX, offsetY])) {
      return;
    }
    const rect = container.getBoundingClientRect();
    let left = offsetX;
    let top = offsetY;
    if (offsetX + MENU_EDGE_X > rect.width) {
      left = offsetX - MENU_SHIFT_X;
    }
    if (offsetY + MENU_EDGE_Y > rect.height) {
      top = Math.max(rect.height - MENU_EDGE_Y, 0);
    }
    setMenuPos({ visible: true, left, top });
  }, []);

  useEffect(() => {
    if (!chart) {
      return undefined;
    }
    if (!brushEnabled) {
      chart.dispatchAction({ type: 'takeGlobalCursor' });
      return undefined;
    }

    chart.dispatchAction({
      type: 'takeGlobalCursor',
      key: 'brush',
      brushOption: { brushType: 'lineX', brushMode: 'single' },
    });

    const handleBrushEnd = (raw: unknown) => {
      const params = raw as BrushEndParams;
      const range = params.areas?.[0]?.range;
      if (range && range.length >= 2) {
        const height = containerRef.current?.getBoundingClientRect().height ?? 0;
        showMenuAt(range[1], height / 2);
      }
      const parsed = parseBrushRange(params);
      if (parsed) {
        callbacksRef.current.onBrushEnd?.(parsed.start, parsed.end);
      }
    };

    chart.on('brushEnd', handleBrushEnd);

    return () => {
      chart.off('brushEnd', handleBrushEnd);
      chart.dispatchAction({ type: 'takeGlobalCursor' });
    };
  }, [chart, brushEnabled, showMenuAt]);

  // 点击图表空白处关闭菜单
  useEffect(() => {
    if (!chart) {
      return undefined;
    }
    const zr = chart.getZr();
    const handler = () => hideMenu();
    zr.on('click', handler);
    return () => {
      zr.off('click', handler);
    };
  }, [chart, hideMenu]);

  // 点击组件外部关闭菜单并清除框选
  useEffect(() => {
    if (!menuPos.visible) {
      return undefined;
    }
    const handler = (event: MouseEvent) => {
      const container = containerRef.current;
      if (container && event.target instanceof Node && !container.contains(event.target)) {
        hideMenu();
        if (chartRef.current) {
          clearChartBrush(chartRef.current);
        }
      }
    };
    document.addEventListener('mousedown', handler);
    return () => {
      document.removeEventListener('mousedown', handler);
    };
  }, [menuPos.visible, hideMenu]);

  const prevVisibleRef = useRef(false);
  useEffect(() => {
    if (prevVisibleRef.current === menuPos.visible) {
      return;
    }
    prevVisibleRef.current = menuPos.visible;
    callbacksRef.current.onBrushMenuVisibleChange?.(menuPos.visible);
  }, [menuPos.visible]);

  useImperativeHandle(
    ref,
    () => ({
      getInstance: () => chartRef.current,
      hideMenu,
      clearBrush: () => {
        if (chartRef.current) {
          clearChartBrush(chartRef.current);
        }
      },
      resize: () => chartRef.current?.resize(),
    }),
    [hideMenu],
  );

  const handleMenuSelect = useCallback(
    (key: string) => {
      callbacksRef.current.onBrushMenuClick?.(key);
      hideMenu();
    },
    [hideMenu],
  );

  const dataReady = useMemo(() => hasData(option), [option]);

  const chartStyle = {
    width: opts?.width ?? '100%',
    height: opts?.height ?? '100%',
  };

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ position: 'relative', height: '100%', ...style }}
    >
      <div ref={canvasRef} style={chartStyle} />
      {loading && loadingRender !== undefined ? (
        <StatusOverlay>{loadingRender}</StatusOverlay>
      ) : null}
      {!loading && !dataReady ? (
        <StatusOverlay>{emptyRender ?? '暂无数据'}</StatusOverlay>
      ) : null}
      {menuPos.visible
        ? (brushMenuChildren ?? (
            <BrushMenu
              items={brushMenu ?? []}
              onSelect={handleMenuSelect}
              className={menuClassName}
              style={{ left: menuPos.left, top: menuPos.top, ...menuStyle }}
            />
          ))
        : null}
    </div>
  );
};

export default ReactECharts;
