/** 写死的演示数据：包含真实 0、缺失值与尾部无效值 */

const BASE = new Date(2024, 0, 2, 10, 0, 0).getTime();
const MINUTE = 60 * 1000;

/** [时间, 流量]；null 表示无数据（规整后断线），0 表示真实为 0 */
export const trafficSeries: Array<[number, number | null | undefined]> = [
  [BASE + 0 * MINUTE, 12.4],
  [BASE + 1 * MINUTE, 18.1],
  [BASE + 2 * MINUTE, 0],
  [BASE + 3 * MINUTE, 22.7],
  [BASE + 4 * MINUTE, undefined],
  [BASE + 5 * MINUTE, 31.5],
  [BASE + 6 * MINUTE, 27.2],
  [BASE + 7 * MINUTE, '' as unknown as undefined],
  [BASE + 8 * MINUTE, 35.9],
  [BASE + 9 * MINUTE, 0],
  [BASE + 10 * MINUTE, 41.3],
];

export const categoryData = [
  { name: 'HTTP', value: 320 },
  { name: 'DNS', value: 180 },
  { name: 'SSH', value: 96 },
  { name: 'SMB', value: 64 },
];

export const pieData = [
  { name: '正常', value: 72 },
  { name: '异常', value: 18 },
  { name: '未知', value: 10 },
];
