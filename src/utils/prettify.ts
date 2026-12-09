import type { ECOption } from '../types';

interface FixResult {
  changed: boolean;
  next: unknown;
}

/**
 * 判定是否需要规整为 null。
 * 规则：只规整**无效值**（undefined / '' / NaN / Infinity），**0 必须保留**。
 * 已是 null 的值不算变化。
 */
const fixValue = (value: unknown): FixResult => {
  if (value === null) {
    return { changed: false, next: value };
  }
  if (value === undefined || value === '') {
    return { changed: true, next: null };
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    return { changed: true, next: null };
  }
  return { changed: false, next: value };
};

const fixPoint = (point: unknown): FixResult => {
  if (point === undefined) {
    return { changed: true, next: null };
  }
  if (typeof point === 'number' || typeof point === 'string') {
    return fixValue(point);
  }

  if (Array.isArray(point)) {
    // [time, value] 形式取值下标 1；单元素数组取下标 0
    const index = point.length === 1 ? 0 : point.length >= 2 ? 1 : -1;
    if (index < 0) {
      return { changed: false, next: point };
    }
    const fixed = fixValue(point[index]);
    if (!fixed.changed) {
      return { changed: false, next: point };
    }
    const next = point.slice();
    next[index] = fixed.next;
    return { changed: true, next };
  }

  if (point && typeof point === 'object' && 'value' in point) {
    const holder = point as { value: unknown };
    const fixed = fixPoint(holder.value);
    if (!fixed.changed) {
      return { changed: false, next: point };
    }
    return { changed: true, next: { ...holder, value: fixed.next } };
  }

  return { changed: false, next: point };
};

/**
 * 规整折线 series 中的无效值为 null，避免缺失数据被渲染成 0 而使折线掉底。
 *
 * - 全量扫描（不只尾部）
 * - 只处理 `type: 'line'` 且 `data` 为数组的 series
 * - 0 一律保留
 * - 不修改入参：需要改动时克隆；无变化时返回**原引用**
 */
export const prettifyOption = <T extends ECOption>(option: T): T => {
  const series = option.series;
  if (!series) {
    return option;
  }

  const isArray = Array.isArray(series);
  const list = (isArray ? series : [series]) as Array<Record<string, any>>;

  let changed = false;
  const nextList = list.map((item) => {
    if (!item || item.type !== 'line' || !Array.isArray(item.data)) {
      return item;
    }
    let itemChanged = false;
    const source = item.data as unknown[];
    const data: unknown[] = new Array(source.length);
    // 用下标遍历而非 map，以覆盖稀疏数组的空洞
    for (let index = 0; index < source.length; index += 1) {
      const fixed = fixPoint(source[index]);
      if (fixed.changed) {
        itemChanged = true;
      }
      data[index] = fixed.next;
    }
    if (!itemChanged) {
      return item;
    }
    changed = true;
    return { ...item, data };
  });

  if (!changed) {
    return option;
  }

  return {
    ...option,
    series: isArray ? nextList : nextList[0],
  } as T;
};
