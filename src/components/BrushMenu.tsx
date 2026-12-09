import type * as React from 'react';
import type { BrushMenuItem } from '../types';

export interface BrushMenuProps {
  items: BrushMenuItem[];
  onSelect: (key: string) => void;
  className?: string;
  style?: React.CSSProperties;
}

const containerStyle: React.CSSProperties = {
  position: 'absolute',
  minWidth: 96,
  padding: 4,
  background: '#fff',
  borderRadius: 4,
  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
  fontSize: 12,
  color: '#333',
  zIndex: 10,
};

const itemStyle: React.CSSProperties = {
  padding: '6px 12px',
  borderRadius: 2,
  whiteSpace: 'nowrap',
  cursor: 'pointer',
};

/** 默认框选菜单：内联样式，不依赖任何 UI 库 */
export const BrushMenu = ({ items, onSelect, className, style }: BrushMenuProps) => {
  const visibleItems = items.filter((item) => !item.hidden);

  if (visibleItems.length === 0) {
    return null;
  }

  return (
    <div className={className} role="menu" style={{ ...containerStyle, ...style }}>
      {visibleItems.map((item) => (
        <div
          key={item.key}
          role="menuitem"
          aria-disabled={item.disabled || undefined}
          style={{
            ...itemStyle,
            opacity: item.disabled ? 0.5 : 1,
            cursor: item.disabled ? 'not-allowed' : 'pointer',
          }}
          onClick={() => {
            if (!item.disabled) {
              onSelect(item.key);
            }
          }}
        >
          {item.label}
        </div>
      ))}
    </div>
  );
};
