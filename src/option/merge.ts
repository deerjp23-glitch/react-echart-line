import type { ECOption } from '../types';

/**
 * 顶层浅合并：用户 option 的顶层 key 覆盖默认配置，数组整体替换，不做深度合并。
 * 值为 `undefined` 的 key 视为未提供，不覆盖默认值。
 */
export const mergeOption = (base: ECOption, override: ECOption): ECOption => {
  const result: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value !== undefined) {
      result[key] = value;
    }
  }
  return result as ECOption;
};
