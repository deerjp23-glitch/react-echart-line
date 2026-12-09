import type * as React from 'react';

export interface StatusOverlayProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const baseStyle: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 14,
  color: 'var(--sub-text-color, #999)',
  pointerEvents: 'none',
};

/** 空态 / 加载态覆盖层：不销毁图表实例 */
export const StatusOverlay = ({ children, className, style }: StatusOverlayProps) => (
  <div className={className} style={{ ...baseStyle, ...style }}>
    {children}
  </div>
);
