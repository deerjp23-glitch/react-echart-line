import { useMemo, useState } from 'react';
import {
  CHART_COLORS,
  getDataZoom,
  ReactECharts,
  timeAxis,
  type ECOption,
} from 'react-echarts-line';
import { categoryData, pieData, trafficSeries } from './data';

const panelStyle = {
  border: '1px solid #e8e8e8',
  borderRadius: 8,
  padding: 16,
  marginBottom: 16,
} as const;

export const App = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [loading, setLoading] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [brushRange, setBrushRange] = useState<[number, number] | null>(null);
  const [log, setLog] = useState('（框选图表后可在此看到回调结果）');

  const lineOption = useMemo(
    () =>
      ({
        xAxis: timeAxis,
        yAxis: { name: 'Mbps' },
        series: [
          {
            name: '入方向流量',
            type: 'line',
            data: empty ? [] : trafficSeries,
          },
        ],
      }) as ECOption,
    [empty],
  );

  const barOption = useMemo(
    () =>
      ({
        xAxis: { type: 'category', data: categoryData.map((item) => item.name) },
        yAxis: { type: 'value' },
        dataZoom: getDataZoom(categoryData.length),
        series: [
          {
            name: '会话数',
            type: 'bar',
            data: categoryData.map((item) => item.value),
            color: CHART_COLORS[0],
          },
        ],
      }) as ECOption,
    [],
  );

  const pieOption = useMemo(
    () =>
      ({
        series: [
          {
            name: '状态分布',
            type: 'pie',
            radius: ['40%', '70%'],
            data: pieData,
          },
        ],
      }) as ECOption,
    [],
  );

  return (
    <div
      style={{
        maxWidth: 960,
        margin: '0 auto',
        padding: 24,
        fontFamily: 'system-ui, sans-serif',
        background: theme === 'dark' ? '#141414' : '#fff',
        color: theme === 'dark' ? '#eee' : '#333',
        minHeight: '100vh',
      }}
    >
      <h1 style={{ fontSize: 20 }}>react-echarts-line demo</h1>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <button type="button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
          切换主题（当前 {theme}）
        </button>
        <button type="button" onClick={() => setLoading((value) => !value)}>
          切换加载态
        </button>
        <button type="button" onClick={() => setEmpty((value) => !value)}>
          切换空数据
        </button>
      </div>

      <section style={panelStyle}>
        <h2 style={{ fontSize: 16 }}>时间轴折线 + 框选 + 默认菜单</h2>
        <p style={{ fontSize: 12, color: '#888' }}>
          数据中包含真实 0、缺失值（undefined / 空串）与尾部无效值；缺失值会被规整为 null
          并在图中断开，真实 0 保留为 0。
        </p>
        <div style={{ height: 320 }}>
          <ReactECharts
            option={lineOption}
            theme={theme}
            loading={loading}
            onBrushEnd={(start, end) => {
              setBrushRange([start, end]);
              setLog(`框选范围：${new Date(start).toLocaleTimeString()} ~ ${new Date(end).toLocaleTimeString()}`);
            }}
            brushMenu={[
              { key: 'detail', label: '查看详情' },
              { key: 'export', label: '导出该时间段' },
            ]}
            onBrushMenuClick={(key) => setLog(`点击菜单项：${key}`)}
            onBrushMenuVisibleChange={(visible) =>
              setLog((prev) => `${prev}｜菜单${visible ? '打开' : '关闭'}`)
            }
          />
        </div>
        <p style={{ fontSize: 12 }}>
          回调记录：{log}
          {brushRange ? `（原始时间戳 ${brushRange[0]} ~ ${brushRange[1]}）` : ''}
        </p>
      </section>

      <section style={panelStyle}>
        <h2 style={{ fontSize: 16 }}>柱状图（默认配色）</h2>
        <div style={{ height: 260 }}>
          <ReactECharts option={barOption} theme={theme} />
        </div>
      </section>

      <section style={panelStyle}>
        <h2 style={{ fontSize: 16 }}>饼图</h2>
        <div style={{ height: 260 }}>
          <ReactECharts option={pieOption} theme={theme} />
        </div>
      </section>
    </div>
  );
};
