import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ReactECharts from '../src/components/ReactECharts';
import type { ECOption, ReactEChartsHandle } from '../src/types';

const { instances, createInstance } = vi.hoisted(() => {
  type Handler = (...args: any[]) => void;

  const createInstance = () => {
    const handlers = new Map<string, Set<Handler>>();
    const zrHandlers = new Map<string, Set<Handler>>();

    const bind = (map: Map<string, Set<Handler>>) => ({
      on: (name: string, handler: Handler) => {
        if (!map.has(name)) {
          map.set(name, new Set());
        }
        map.get(name)!.add(handler);
      },
      off: (name: string, handler: Handler) => {
        map.get(name)?.delete(handler);
      },
    });

    const chartBind = bind(handlers);
    const zrBind = bind(zrHandlers);

    return {
      setOption: vi.fn(),
      on: vi.fn(chartBind.on),
      off: vi.fn(chartBind.off),
      getZr: () => ({ on: vi.fn(zrBind.on), off: vi.fn(zrBind.off) }),
      dispatchAction: vi.fn(),
      containPixel: vi.fn(() => true),
      resize: vi.fn(),
      dispose: vi.fn(),
      showLoading: vi.fn(),
      hideLoading: vi.fn(),
      emit: (name: string, ...args: any[]) => {
        handlers.get(name)?.forEach((handler) => handler(...args));
      },
      handlerCount: (name: string) => handlers.get(name)?.size ?? 0,
    };
  };

  const instances: Array<ReturnType<typeof createInstance>> = [];
  return { instances, createInstance };
});

vi.mock('echarts/core', () => ({
  init: vi.fn(() => {
    const instance = createInstance();
    instances.push(instance);
    return instance;
  }),
  use: vi.fn(),
  registerTheme: vi.fn(),
  registerMap: vi.fn(),
}));

const lineOption = (data: unknown[]) =>
  ({ series: [{ type: 'line', data }] }) as unknown as ECOption;

const last = () => instances[instances.length - 1];

const lastOption = () => last().setOption.mock.calls.at(-1)?.[0] as any;

beforeEach(() => {
  instances.length = 0;
});

describe('ReactECharts 生命周期与配置', () => {
  it('初始化并注入默认配置', () => {
    render(<ReactECharts option={lineOption([[1, 2]])} />);

    expect(last().setOption).toHaveBeenCalledTimes(1);
    expect(lastOption().color).toBeDefined();
    expect(lastOption().series).toHaveLength(1);
  });

  it('不修改传入的 option', () => {
    const data = [[1, undefined], [2, 0]];
    render(<ReactECharts option={lineOption(data)} />);

    expect(data[0][1]).toBeUndefined();
    expect(data[1][1]).toBe(0);
  });

  it('不访问 localStorage', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem');
    render(<ReactECharts option={lineOption([[1, 2]])} theme="dark" />);

    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('主题切换会重新应用色板', () => {
    const { rerender } = render(<ReactECharts option={lineOption([[1, 2]])} theme="light" />);
    const light = lastOption();

    rerender(<ReactECharts option={lineOption([[1, 2]])} theme="dark" />);
    const dark = lastOption();

    expect(dark.legend.inactiveColor).not.toBe(light.legend.inactiveColor);
  });

  it('notMerge / lazyUpdate 透传', () => {
    render(<ReactECharts option={lineOption([[1, 2]])} notMerge lazyUpdate />);

    expect(last().setOption).toHaveBeenCalledWith(expect.anything(), {
      notMerge: true,
      lazyUpdate: true,
    });
  });

  it('onEvents 绑定并在卸载时解除', () => {
    const handler = vi.fn();
    const { unmount } = render(
      <ReactECharts option={lineOption([[1, 2]])} onEvents={{ click: handler }} />,
    );

    expect(last().on).toHaveBeenCalledWith('click', handler);
    unmount();
    expect(last().off).toHaveBeenCalledWith('click', handler);
  });

  it('卸载时释放实例', () => {
    const { unmount } = render(<ReactECharts option={lineOption([[1, 2]])} />);
    const instance = last();

    unmount();
    expect(instance.dispose).toHaveBeenCalled();
  });

  it('ref 暴露实例与方法', () => {
    const ref = createRef<ReactEChartsHandle>();
    render(<ReactECharts ref={ref} option={lineOption([[1, 2]])} />);

    expect(ref.current?.getInstance()).toBe(last());
    ref.current?.resize();
    expect(last().resize).toHaveBeenCalled();
  });
});

describe('ReactECharts 加载态与空态', () => {
  it('loading 使用 ECharts 内置 loading', () => {
    render(<ReactECharts option={lineOption([[1, 2]])} loading />);

    expect(last().showLoading).toHaveBeenCalled();
  });

  it('提供 loadingRender 时不调用内置 loading', () => {
    render(
      <ReactECharts
        option={lineOption([[1, 2]])}
        loading
        loadingRender={<span>加载中</span>}
      />,
    );

    expect(last().showLoading).not.toHaveBeenCalled();
    expect(screen.getByText('加载中')).toBeTruthy();
  });

  it('空数据显示默认空态', () => {
    render(<ReactECharts option={lineOption([])} />);

    expect(screen.getByText('暂无数据')).toBeTruthy();
  });

  it('emptyRender 覆盖默认空态', () => {
    render(<ReactECharts option={lineOption([])} emptyRender={<span>没有数据</span>} />);

    expect(screen.getByText('没有数据')).toBeTruthy();
  });

  it('加载态优先于空态', () => {
    render(<ReactECharts option={lineOption([])} loading loadingRender={<span>加载中</span>} />);

    expect(screen.getByText('加载中')).toBeTruthy();
    expect(screen.queryByText('暂无数据')).toBeNull();
  });
});

describe('ReactECharts 框选与菜单', () => {
  const brushProps = {
    onBrushEnd: vi.fn(),
    onBrushMenuClick: vi.fn(),
    onBrushMenuVisibleChange: vi.fn(),
    brushMenu: [
      { key: 'detail', label: '查看详情' },
      { key: 'disabled', label: '禁用项', disabled: true },
    ],
  };

  const emitBrushEnd = (params: unknown) => {
    act(() => {
      last().emit('brushEnd', params);
    });
  };

  it('未启用框选时不注册 brushEnd，也不注入 brush 配置', () => {
    render(<ReactECharts option={lineOption([[1, 2]])} />);

    expect(last().handlerCount('brushEnd')).toBe(0);
    expect(lastOption().brush).toBeUndefined();
  });

  it('启用框选时注入 brush 配置', () => {
    render(<ReactECharts option={lineOption([[1, 2]])} onBrushEnd={vi.fn()} />);

    expect(lastOption().brush).toMatchObject({
      brushType: 'lineX',
      xAxisIndex: 'all',
      transformable: false,
    });
  });

  it('用户自定义 brush 配置优先', () => {
    const option = { ...lineOption([[1, 2]]), brush: { brushType: 'rect' } } as unknown as ECOption;
    render(<ReactECharts option={option} onBrushEnd={vi.fn()} />);

    expect(lastOption().brush).toMatchObject({ brushType: 'rect', xAxisIndex: 'all' });
  });

  it('框选结束触发回调并展示默认菜单', () => {
    const onBrushEnd = vi.fn();
    const onVisibleChange = vi.fn();
    render(
      <ReactECharts
        option={lineOption([[1, 2]])}
        onBrushEnd={onBrushEnd}
        onBrushMenuVisibleChange={onVisibleChange}
        brushMenu={brushProps.brushMenu}
      />,
    );

    emitBrushEnd({ areas: [{ coordRanges: [[1000, 2000]], range: [10, 50] }] });

    expect(onBrushEnd).toHaveBeenCalledWith(1000, 2000);
    expect(screen.getByText('查看详情')).toBeTruthy();
    expect(onVisibleChange).toHaveBeenCalledWith(true);
  });

  it('点击菜单项触发回调并关闭菜单', () => {
    const onBrushMenuClick = vi.fn();
    render(
      <ReactECharts
        option={lineOption([[1, 2]])}
        onBrushEnd={vi.fn()}
        onBrushMenuClick={onBrushMenuClick}
        brushMenu={brushProps.brushMenu}
      />,
    );

    emitBrushEnd({ areas: [{ coordRanges: [[1000, 2000]], range: [10, 50] }] });
    fireEvent.click(screen.getByText('查看详情'));

    expect(onBrushMenuClick).toHaveBeenCalledWith('detail');
    expect(screen.queryByText('查看详情')).toBeNull();
  });

  it('禁用菜单项不触发回调', () => {
    const onBrushMenuClick = vi.fn();
    render(
      <ReactECharts
        option={lineOption([[1, 2]])}
        onBrushEnd={vi.fn()}
        onBrushMenuClick={onBrushMenuClick}
        brushMenu={brushProps.brushMenu}
      />,
    );

    emitBrushEnd({ areas: [{ coordRanges: [[1000, 2000]], range: [10, 50] }] });
    fireEvent.click(screen.getByText('禁用项'));

    expect(onBrushMenuClick).not.toHaveBeenCalled();
    expect(screen.getByText('禁用项')).toBeTruthy();
  });

  it('无效范围不触发回调', () => {
    const onBrushEnd = vi.fn();
    render(<ReactECharts option={lineOption([[1, 2]])} onBrushEnd={onBrushEnd} />);

    emitBrushEnd({ areas: [{ coordRanges: [[1000]] }] });

    expect(onBrushEnd).not.toHaveBeenCalled();
  });

  it('点击组件外部关闭菜单并清除框选', () => {
    render(
      <ReactECharts
        option={lineOption([[1, 2]])}
        onBrushEnd={vi.fn()}
        brushMenu={brushProps.brushMenu}
      />,
    );

    emitBrushEnd({ areas: [{ coordRanges: [[1000, 2000]], range: [10, 50] }] });
    fireEvent.mouseDown(document.body);

    expect(screen.queryByText('查看详情')).toBeNull();
    expect(last().dispatchAction).toHaveBeenCalledWith({ type: 'brush', areas: [] });
  });

  it('brushMenuChildren 插槽优先于默认菜单', () => {
    render(
      <ReactECharts
        option={lineOption([[1, 2]])}
        onBrushEnd={vi.fn()}
        brushMenu={brushProps.brushMenu}
        brushMenuChildren={<span>自定义菜单</span>}
      />,
    );

    emitBrushEnd({ areas: [{ coordRanges: [[1000, 2000]], range: [10, 50] }] });

    expect(screen.getByText('自定义菜单')).toBeTruthy();
    expect(screen.queryByText('查看详情')).toBeNull();
  });
});
