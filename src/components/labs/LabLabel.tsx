import React from 'react';
import { Html } from '@react-three/drei';

interface LabLabelProps {
  position: [number, number, number];
  color?: string;
  fontSize?: number;
  anchorX?: string;
  rotation?: [number, number, number];
  children: React.ReactNode;
}

export const LabLabel: React.FC<LabLabelProps> = ({ position, color = '#e2e8f0', children }) => {
  return (
    <Html position={position} center zIndexRange={[5, 0]}>
      <div
        className="pointer-events-none select-none whitespace-nowrap rounded-md border border-white/10 bg-slate-950/80 px-2 py-0.5 text-[11px] font-semibold shadow backdrop-blur-sm"
        style={{ color }}
      >
        {children}
      </div>
    </Html>
  );
};
