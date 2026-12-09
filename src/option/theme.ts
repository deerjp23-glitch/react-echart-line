export interface ThemePalette {
  titleColor: string;
  lineColor: string;
  legendTextColor: string;
  legendInactiveColor: string;
  axisLabelColor: string;
}

export const lightPalette: ThemePalette = {
  titleColor: '#333',
  lineColor: '#f0f0f0',
  legendTextColor: '#333',
  legendInactiveColor: '#ccc',
  axisLabelColor: '#666',
};

export const darkPalette: ThemePalette = {
  titleColor: 'rgba(255, 255, 255, 0.8)',
  lineColor: '#545454',
  legendTextColor: 'rgba(255, 255, 255, 0.8)',
  legendInactiveColor: '#666',
  axisLabelColor: 'rgba(255, 255, 255, 0.8)',
};

/** 仅 `dark` 使用暗色板，其余（含自定义主题名）使用亮色板 */
export const resolvePalette = (theme?: string): ThemePalette =>
  theme === 'dark' ? darkPalette : lightPalette;
