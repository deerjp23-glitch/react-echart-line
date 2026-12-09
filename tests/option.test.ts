import { describe, expect, it } from 'vitest';
import { CHART_COLORS } from '../src/option/colors';
import { getDataZoom, SHOW_DATAZOOM_CATEGORIES_COUNT } from '../src/option/dataZoom';
import { createDefaultOption } from '../src/option/defaultOption';
import { mergeOption } from '../src/option/merge';
import { darkPalette, lightPalette } from '../src/option/theme';
import { createTimeAxis, timeAxis } from '../src/option/timeAxis';
import { parseBrushRange } from '../src/utils/brush';

describe('createDefaultOption', () => {
  it('默认注入颜色、图例与动画开关', () => {
    const option = createDefaultOption('light') as any;

    expect(option.color).toBe(CHART_COLORS);
    expect(option.legend.type).toBe('scroll');
    expect(option.animation).toBe(false);
    expect(option.toolbox.show).toBe(false);
  });

  it('默认只有单个 yAxis，且不默认开启 brush', () => {
    const option = createDefaultOption('light') as any;

    expect(Array.isArray(option.yAxis)).toBe(false);
    expect(option.brush).toBeUndefined();
  });

  it('主题只影响色板，不访问 localStorage', () => {
    const light = createDefaultOption('light') as any;
    const dark = createDefaultOption('dark') as any;

    expect(light.legend.inactiveColor).toBe(lightPalette.legendInactiveColor);
    expect(dark.legend.inactiveColor).toBe(darkPalette.legendInactiveColor);
    expect(dark.yAxis.axisLabel.color).toBe(darkPalette.axisLabelColor);
  });
});

describe('mergeOption', () => {
  it('顶层浅合并，用户值覆盖默认值', () => {
    const base = { color: ['#000'], legend: { show: true }, animation: false } as any;
    const override = { legend: { show: false }, animation: true } as any;

    const result = mergeOption(base, override) as any;

    expect(result.color).toEqual(['#000']);
    expect(result.legend).toEqual({ show: false });
    expect(result.animation).toBe(true);
  });

  it('数组整体替换，不做深度合并', () => {
    const base = { yAxis: [{ min: 0 }, { min: 1 }] } as any;
    const override = { yAxis: [{ min: 10 }] } as any;

    const result = mergeOption(base, override) as any;

    expect(result.yAxis).toEqual([{ min: 10 }]);
  });

  it('undefined 不覆盖默认值', () => {
    const base = { animation: false } as any;
    const override = { animation: undefined } as any;

    expect((mergeOption(base, override) as any).animation).toBe(false);
  });

  it('不修改入参', () => {
    const base = { animation: false } as any;
    const override = { animation: true } as any;

    mergeOption(base, override);

    expect(base.animation).toBe(false);
    expect(override.animation).toBe(true);
  });
});

describe('timeAxis', () => {
  it('暴露 axisLabel.formatter（调用方存在深层访问）', () => {
    expect(typeof (timeAxis as any).axisLabel.formatter).toBe('function');
  });

  const format = (value: number, pad = false) => {
    const axis = createTimeAxis({ padLabel: pad }) as any;
    return axis.axisLabel.formatter(value);
  };

  it('非零点格式化为 HH:mm', () => {
    const date = new Date(2024, 0, 2, 13, 5);
    expect(format(date.getTime())).toBe('13:05');
  });

  it('零点格式化为 MM-DD', () => {
    const date = new Date(2024, 0, 2, 0, 0);
    expect(format(date.getTime())).toBe('01-02');
  });

  it('padLabel 默认关闭，开启时补空格', () => {
    const date = new Date(2024, 0, 2, 13, 5);
    expect(format(date.getTime())).toBe('13:05');
    expect(format(date.getTime(), true)).toBe('13:05    ');
  });

  it('无效时间返回空串', () => {
    expect(format(Number.NaN)).toBe('');
  });
});

describe('getDataZoom', () => {
  it('分类数超过阈值时显示 slider', () => {
    const [slider] = getDataZoom(SHOW_DATAZOOM_CATEGORIES_COUNT + 1) as any[];

    expect(slider.show).toBe(true);
    expect(slider.disabled).toBe(false);
  });

  it('分类数不超过阈值时隐藏并禁用 slider', () => {
    const [slider] = getDataZoom(SHOW_DATAZOOM_CATEGORIES_COUNT) as any[];

    expect(slider.show).toBe(false);
    expect(slider.disabled).toBe(true);
  });
});

describe('parseBrushRange', () => {
  it('解析有效范围', () => {
    expect(parseBrushRange({ areas: [{ coordRanges: [[1000, 2000]] }] })).toEqual({
      start: 1000,
      end: 2000,
    });
  });

  it('支持 Date 与字符串', () => {
    const start = new Date(1000);
    expect(parseBrushRange({ areas: [{ coordRanges: [[start, '1970-01-01T00:00:02.000Z']] }] })).toEqual({
      start: 1000,
      end: 2000,
    });
  });

  it('范围缺失、长度不符或时间无效时返回 null', () => {
    expect(parseBrushRange({})).toBeNull();
    expect(parseBrushRange({ areas: [] })).toBeNull();
    expect(parseBrushRange({ areas: [{ coordRanges: [[1000]] }] })).toBeNull();
    expect(parseBrushRange({ areas: [{ coordRanges: [[1000, 'not-a-date']] }] })).toBeNull();
  });
});
