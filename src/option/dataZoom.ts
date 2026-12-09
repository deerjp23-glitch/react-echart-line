import type { ECOption } from '../types';

/** 显示 dataZoom 时的分类个数 */
export const SHOW_DATAZOOM_CATEGORIES_COUNT = 50;

export const getDataZoom = (categoryCount: number): NonNullable<ECOption['dataZoom']> => [
  {
    type: 'slider',
    show: categoryCount > SHOW_DATAZOOM_CATEGORIES_COUNT,
    disabled: categoryCount <= SHOW_DATAZOOM_CATEGORIES_COUNT,
    startValue: 0,
    endValue: SHOW_DATAZOOM_CATEGORIES_COUNT,
    maxValueSpan: SHOW_DATAZOOM_CATEGORIES_COUNT,
  },
  {
    type: 'inside',
    startValue: 0,
    endValue: SHOW_DATAZOOM_CATEGORIES_COUNT,
    minValueSpan: 10,
    maxValueSpan: SHOW_DATAZOOM_CATEGORIES_COUNT,
    zoomOnMouseWheel: false,
  },
];
