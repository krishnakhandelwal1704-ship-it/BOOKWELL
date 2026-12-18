"use client";

import React, { useEffect, useRef } from "react";

interface NetNode {
  x: number;
  y: number;
  z: number;
  r: number;
  baseAlpha: number;
  phase: number;
  speed: number;
  tone: "white" | "cyan" | "blue";
}

interface DataPacket {
  fromIdx: number;
  toIdx: number;
  progress: number;
  speed: number;
}

function buildNetworkField() {
  const nodes: NetNode[] = [];
  let seed = 42019;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Structured layered nodes + organic clusters for a crisp server-mesh look
  const cols = 16;
  const rows = 10;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const jitterX = (rand() - 0.5) * 0.045;
      const jitterY = (rand() - 0.5) * 0.055;
      const x = Math.max(0.03, Math.min(0.97, (c + 0.5) / cols + jitterX));
      const y = Math.max(0.04, Math.min(0.96, (r + 0.5) / rows + jitterY));
      const z = 0.45 + rand() * 0.65;
      const pick = rand();
      const tone: NetNode["tone"] =
        pick > 0.78 ? "white" : pick > 0.35 ? "cyan" : "blue";

      nodes.push({
        x,
        y,
        z,
        r: (0.9 + rand() * 1.5) * z,
        baseAlpha: 0.22 + rand() * 0.55,
        phase: rand() * Math.PI * 2,
        speed: 0.7 + rand() * 1.1,
        tone,
      });
    }
  }

  const edges: [number, number][] = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.135 && edges.length < 220) {
        edges.push([i, j]);
      }
    }
  }

  const packets: DataPacket[] = Array.from({ length: 28 }, (_, idx) => {
    const edge = edges[(idx * 7) % Math.max(1, edges.length)] || [0, 1];
    return {
      fromIdx: edge[0],
      toIdx: edge[1],
      progress: (idx * 0.19) % 1,
      speed: 0.22 + (idx % 5) * 0.06,
    };
  });

  return { nodes, edges, packets };
}

function nodeRgba(tone: NetNode["tone"], alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha)).toFixed(3);
  if (tone === "white") return `rgba(255, 255, 255, ${a})`;
  if (tone === "cyan") return `rgba(148, 163, 184, ${a})`;
  return `rgba(100, 116, 139, ${a})`;
}

export default function NightLightsBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { nodes, edges, packets } = buildNetworkField();
    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let lastTime = performance.now();
    const startTime = lastTime;

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = reducedMotion ? 0 : (now - startTime) / 1000;

      // Deep midnight navy-slate base
      ctx.fillStyle = "#F8F9FA";
      ctx.fillRect(0, 0, width, height);

      // Center & side atmospheric light pools
      const centerGlow = ctx.createRadialGradient(
        width * 0.56,
        height * 0.46,
        12,
        width * 0.56,
        height * 0.46,
        Math.max(width, height) * 0.58
      );
      centerGlow.addColorStop(0, "rgba(255, 255, 255, 0.85)");
      centerGlow.addColorStop(0.55, "rgba(203, 213, 225, 0.35)");
      centerGlow.addColorStop(1, "rgba(248, 249, 250, 0)");
      ctx.fillStyle = centerGlow;
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural data-grid lines
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1;
      const step = 64;
      const shiftX = reducedMotion ? 0 : (elapsed * 6) % step;
      for (let gx = -step + shiftX; gx < width + step; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx - width * 0.08, height);
        ctx.stroke();
      }
      for (let gy = 0; gy < height + step; gy += step) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // Interconnected data threads
      ctx.lineWidth = 0.85;
      for (let i = 0; i < edges.length; i++) {
        const a = nodes[edges[i][0]];
        const b = nodes[edges[i][1]];
        ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
        ctx.beginPath();
        ctx.moveTo(a.x * width, a.y * height);
        ctx.lineTo(b.x * width, b.y * height);
        ctx.stroke();
      }

      // Streaming light packets along threads
      for (let i = 0; i < packets.length; i++) {
        const pkt = packets[i];
        if (!reducedMotion) {
          pkt.progress = (pkt.progress + pkt.speed * dt) % 1;
        }
        const a = nodes[pkt.fromIdx];
        const b = nodes[pkt.toIdx];
        const px = (a.x + (b.x - a.x) * pkt.progress) * width;
        const py = (a.y + (b.y - a.y) * pkt.progress) * height;

        ctx.fillStyle = "rgba(71, 85, 105, 0.72)";
        ctx.beginPath();
        ctx.arc(px, py, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Network nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const px = n.x * width;
        const py = n.y * height;
        const pulse = reducedMotion
          ? 1
          : 0.82 + 0.18 * Math.sin(elapsed * n.speed + n.phase);
        const alpha = n.baseAlpha * pulse;

        ctx.fillStyle = nodeRgba(n.tone, alpha);
        ctx.beginPath();
        ctx.arc(px, py, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#030A17]"
    >
      <canvas ref={canvasRef} className="h-full w-full block" />
    </div>
  );
}
