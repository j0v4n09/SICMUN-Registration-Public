"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type DynamicWaveCanvasBackgroundProps = {
  className?: string;
  opacity?: number;
};

export function DynamicWaveCanvasBackground({
  className,
  opacity = 0.35,
}: DynamicWaveCanvasBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setEnabled(!mq.matches);
    const onChange = (event: MediaQueryListEvent) =>
      setEnabled(!event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let imageData: ImageData | null = null;
    let data: Uint8ClampedArray | null = null;
    const SCALE = 2;
    let frameId = 0;

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
      width = Math.floor(canvas.width / SCALE);
      height = Math.floor(canvas.height / SCALE);
      imageData = ctx.createImageData(width, height);
      data = imageData.data;
    };

    const startTime = Date.now();

    const SIN_TABLE = new Float32Array(1024);
    const COS_TABLE = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const angle = (i / 1024) * Math.PI * 2;
      SIN_TABLE[i] = Math.sin(angle);
      COS_TABLE[i] = Math.cos(angle);
    }

    const fastSin = (x: number) => {
      const index =
        Math.floor(((x % (Math.PI * 2)) / (Math.PI * 2)) * 1024) & 1023;
      return SIN_TABLE[index];
    };

    const fastCos = (x: number) => {
      const index =
        Math.floor(((x % (Math.PI * 2)) / (Math.PI * 2)) * 1024) & 1023;
      return COS_TABLE[index];
    };

    const render = () => {
      if (!imageData || !data) return;

      const time = (Date.now() - startTime) * 0.001;

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const u_x = (2 * x - width) / height;
          const u_y = (2 * y - height) / height;

          let a = 0;
          let d = 0;

          for (let i = 0; i < 4; i++) {
            a += fastCos(i - d + time * 0.5 - a * u_x);
            d += fastSin(i * u_y + a);
          }

          const wave = (fastSin(a) + fastCos(d)) * 0.5;
          const intensity = 0.28 + 0.35 * wave;
          const baseVal = 0.08 + 0.12 * fastCos(u_x + u_y + time * 0.3);
          const skyAccent = 0.22 * fastSin(a * 1.5 + time * 0.2);
          const azureAccent = 0.18 * fastCos(d * 2 + time * 0.1);

          const r =
            Math.max(0, Math.min(1, baseVal + azureAccent * 0.35)) *
            intensity;
          const g =
            Math.max(0, Math.min(1, baseVal + skyAccent * 0.55)) * intensity;
          const b =
            Math.max(
              0,
              Math.min(1, baseVal + skyAccent * 1.1 + azureAccent * 0.45),
            ) * intensity;

          const index = (y * width + x) * 4;
          data[index] = r * 255;
          data[index + 1] = g * 255;
          data[index + 2] = b * 255;
          data[index + 3] = 255;
        }
      }

      ctx.putImageData(imageData, 0, 0);
      if (SCALE > 1) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(canvas, 0, 0, width, height, 0, 0, canvas.width, canvas.height);
      }

      frameId = requestAnimationFrame(render);
    };

    resizeCanvas();
    render();

    const observer = new ResizeObserver(resizeCanvas);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, [enabled]);

  if (!enabled) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(232,243,250,0.65),transparent)] dark:bg-[linear-gradient(180deg,rgba(8,17,29,0.65),transparent)]",
          className,
        )}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
      style={{ opacity }}
    />
  );
}
