"use client";

import React from "react";

interface BokehNode {
  id: number;
  leftPercent: number;
  topPercent: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  opacity: number;
  driftX: number;
  driftY: number;
  color: string;
}

const BOKEH_NODES: BokehNode[] = Array.from({ length: 34 }, (_, idx) => {
  const palette = ["#E0F7FF", "#7DD3FC", "#38BDF8", "#6EE7B7", "#FFFFFF"];
  return {
    id: idx,
    leftPercent: ((idx * 29 + 11) % 96) + 2,
    topPercent: ((idx * 43 + 7) % 92) + 4,
    sizePx: 6 + (idx % 5) * 5,
    durationSec: 6 + (idx % 6) * 1.8,
    delaySec: -((idx * 0.9) % 7),
    opacity: 0.25 + (idx % 4) * 0.16,
    driftX: (idx % 2 === 0 ? 1 : -1) * (18 + (idx % 4) * 12),
    driftY: (idx % 3 === 0 ? -1 : 1) * (20 + (idx % 5) * 10),
    color: palette[idx % palette.length],
  };
});

export default function FiberWaveBackground() {
  const wavePaths = Array.from({ length: 24 }, (_, i) => {
    const offset = (i - 11.5) * 28;
    const waveAmp = 58 + (i % 5) * 16;
    const d = [
      `M -120 ${780 + offset * 0.85}`,
      `C 180 ${690 + offset - waveAmp * 0.4}, 420 ${540 + offset + waveAmp * 0.7}, 760 ${370 + offset - waveAmp * 0.5}`,
      `S 1260 ${110 + offset + waveAmp * 0.4}, 1580 ${-70 + offset * 0.9}`,
    ].join(" ");
    return {
      id: i,
      d,
      stroke:
        i % 4 === 0
          ? "#A5F3FC"
          : i % 3 === 0
            ? "#38BDF8"
            : i % 2 === 0
              ? "#0284C7"
              : "#22D3EE",
      strokeWidth: i % 5 === 0 ? 2.2 : 1.25,
      opacity: 0.28 + (i % 4) * 0.16,
      durationSec: 5.5 + (i % 5) * 1.1,
    };
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#030B14]"
    >
      <style jsx global>{`
        @keyframes bwFiberWaveFlow {
          0% {
            stroke-dashoffset: 0;
          }
          100% {
            stroke-dashoffset: -480;
          }
        }
        @keyframes bwFiberFieldRotate {
          0% {
            transform: translate3d(0, 0, 0) rotate(-2deg) scale(1.06);
          }
          50% {
            transform: translate3d(-14px, 10px, 0) rotate(2deg) scale(1.1);
          }
          100% {
            transform: translate3d(0, 0, 0) rotate(-2deg) scale(1.06);
          }
        }
        @keyframes bwFiberBokehPulse {
          0%, 100% {
            transform: translate3d(0, 0, 0) rotate(0deg) scale(0.9);
          }
          50% {
            transform: translate3d(var(--bw-dx, 16px), var(--bw-dy, -18px), 0) rotate(180deg) scale(1.18);
          }
        }
      `}</style>

      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 72% 38%, rgba(56, 189, 248, 0.26), transparent 48%), radial-gradient(circle at 22% 78%, rgba(14, 165, 233, 0.20), transparent 52%)",
        }}
      />

      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        style={{
          animation: "bwFiberFieldRotate 12s ease-in-out infinite",
        }}
      >
        <defs>
          <filter id="bwFiberGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {wavePaths.map((w) => (
          <path
            key={w.id}
            d={w.d}
            fill="none"
            stroke={w.stroke}
            strokeWidth={w.strokeWidth}
            strokeOpacity={w.opacity}
            strokeDasharray="180 65 90 55"
            filter="url(#bwFiberGlow)"
            style={{
              animation: `bwFiberWaveFlow ${w.durationSec}s linear infinite`,
            }}
          />
        ))}
      </svg>

      {BOKEH_NODES.map((node) => (
        <span
          key={node.id}
          style={
            {
              left: `${node.leftPercent}%`,
              top: `${node.topPercent}%`,
              width: `${node.sizePx}px`,
              height: `${node.sizePx}px`,
              opacity: node.opacity,
              backgroundColor: node.color,
              boxShadow: `0 0 ${node.sizePx * 2.2}px ${node.color}`,
              "--bw-dx": `${node.driftX}px`,
              "--bw-dy": `${node.driftY}px`,
              animation: `bwFiberBokehPulse ${node.durationSec}s ease-in-out ${node.delaySec}s infinite`,
            } as React.CSSProperties
          }
          className="absolute rounded-full"
        />
      ))}
    </div>
  );
}
