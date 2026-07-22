import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';

type CornerType = 'root' | 'moss' | 'long_moss';
type CornerPosition = 1 | 2 | 3 | 4;

type CornerStyle = { top?: string; right?: string; bottom?: string; left?: string };

type CornerSetup = {
  tl?: CornerType;
  tr?: Omit<CornerType, 'long_moss'>;
  br?: Omit<CornerType, 'long_moss'>;
  bl?: Omit<CornerType, 'long_moss'>;
};

interface ContainerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  children: ReactNode;
  corners?: CornerSetup;
  style?: CSSProperties;
  innerStyle?: CSSProperties;
}

const defaultCornerStyles: Record<CornerPosition, Partial<Record<CornerType, CornerStyle>>> = {
  1: {
    root: { top: '-20px', left: '-13px' },
    moss: { top: '-17px', left: '-15px' },
    long_moss: { top: '-4px', left: '-4px' },
  },
  2: {
    root: { top: '-22px', right: '-16px' },
    moss: { top: '-4px', right: '-4px' },
  },
  3: {
    root: { bottom: '-16px', right: '-15px' },
    moss: { bottom: '-15px', right: '-14px' },
  },
  4: {
    root: { bottom: '-15px', left: '-16px' },
    moss: { bottom: '-4px', left: '-4px' },
  },
};

export default function Container({
  children,
  corners,
  className,
  style,
  ...divProps
}: ContainerProps) {
    const visible_corners = [
        { position: 1 as const, key: 'tl' as const, type: corners?.tl },
        { position: 2 as const, key: 'tr' as const, type: corners?.tr },
        { position: 3 as const, key: 'br' as const, type: corners?.br },
        { position: 4 as const, key: 'bl' as const, type: corners?.bl },
    ];

    return (
        <div
            className={className}
            style={{
                position: 'relative',
                display: 'block',
                backgroundColor: '#1D1914',
                border: 'solid 6px #61513A',
                borderRadius: '8px',
                boxSizing: 'border-box',
                padding: '0.625rem 1.5rem',
                color: '#FFFDFB',
                '--text-color': '#FFFDFB',
                ...style,
            } as CSSProperties}
            {...divProps}
        >
            {children}

            {visible_corners.map(({ position, type, key }) => {
                if (!type) return null;

                return (
                    <img
                        key={key}
                        src={`/container/corner_${position}_${type}.png`}
                        alt={`corner-${position}`}
                        style={{
                            position: 'absolute',
                            zIndex: 2,
                            pointerEvents: 'none',
                            width: 'auto',
                            height: 'auto',
                            objectFit: 'contain',
                            imageRendering: 'pixelated',
                            ...defaultCornerStyles[position]?.[type as CornerType],
                        }}
                    />
                );
            })}
        </div>
    );
}
