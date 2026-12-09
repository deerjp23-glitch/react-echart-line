import { describe, expect, it } from 'vitest';
import type { ECOption } from '../src/types';
import { prettifyOption } from '../src/utils/prettify';

const line = (data: unknown[]) => ({ type: 'line', data }) as any;

describe('prettifyOption', () => {
  it('保留真实 0，只规整无效值（数组形式）', () => {
    const option = {
      series: [line([[1, undefined], [2, 0], [3, 5], [4, '']])],
    } as unknown as ECOption;

    const result = prettifyOption(option) as any;

    expect(result.series[0].data).toEqual([
      [1, null],
      [2, 0],
      [3, 5],
      [4, null],
    ]);
  });

  it('保留真实 0（对象 + 数组 value 形式，旧实现此处有 bug）', () => {
    const option = {
      series: [line([{ value: [1, 0] }, { value: [2, undefined] }])],
    } as unknown as ECOption;

    const result = prettifyOption(option) as any;

    expect(result.series[0].data[0].value).toEqual([1, 0]);
    expect(result.series[0].data[1].value).toEqual([2, null]);
  });

  it('保留真实 0（对象 + 数字 value 形式，旧实现此处有 bug）', () => {
    const option = {
      series: [line([{ value: 0 }, { value: NaN }])],
    } as unknown as ECOption;

    const result = prettifyOption(option) as any;

    expect(result.series[0].data[0].value).toBe(0);
    expect(result.series[0].data[1].value).toBeNull();
  });

  it('纯数字数组也生效（旧实现为死代码）', () => {
    const option = {
      series: [line([1, 0, NaN, undefined])],
    } as unknown as ECOption;

    const result = prettifyOption(option) as any;

    expect(result.series[0].data).toEqual([1, 0, null, null]);
  });

  it('稀疏数组的空洞也规整为 null', () => {
    const data = [1, 0];
    data[3] = 5;
    const option = { series: [line(data)] } as unknown as ECOption;

    const result = prettifyOption(option) as any;

    expect(result.series[0].data).toEqual([1, 0, null, 5]);
  });

  it('全量规整，不只尾部', () => {
    const option = {
      series: [line([[1, undefined], [2, 5], [3, '']])],
    } as unknown as ECOption;

    const result = prettifyOption(option) as any;

    expect(result.series[0].data[0][1]).toBeNull();
    expect(result.series[0].data[2][1]).toBeNull();
  });

  it('不修改入参', () => {
    const data = [[1, undefined], [2, 0]];
    const option = { series: [line(data)] } as unknown as ECOption;

    prettifyOption(option);

    expect(data[0][1]).toBeUndefined();
    expect(data[1][1]).toBe(0);
  });

  it('无变化时返回原引用', () => {
    const option = { series: [line([[1, 0], [2, 5]])] } as unknown as ECOption;

    expect(prettifyOption(option)).toBe(option);
  });

  it('只处理 line 类型', () => {
    const option = {
      series: [{ type: 'bar', data: [[1, undefined]] }],
    } as unknown as ECOption;

    expect(prettifyOption(option)).toBe(option);
  });

  it('无 series 时返回原引用', () => {
    const option = { title: { text: 'x' } } as unknown as ECOption;

    expect(prettifyOption(option)).toBe(option);
  });
});
