"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

type Spark = {
  x: number;
  y: number;
  previousX: number;
  previousY: number;
  velocityX: number;
  velocityY: number;
  age: number;
  lifetime: number;
  size: number;
  color: string;
};

const colors = ["#ffd77a", "#c5a7ff", "#f2a6d4", "#86e7ef", "#fff2ce"];

export function NewYearFireworks() {
  const path = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (path.startsWith("/admin")) return;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    let animationFrame = 0;
    let lastBurst = 0;
    let sparks: Spark[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * pixelRatio);
      canvas.height = Math.floor(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const burst = () => {
      const centerX = width * (0.16 + Math.random() * 0.68);
      const centerY = height * (0.12 + Math.random() * 0.4);
      const count = 28 + Math.floor(Math.random() * 17);
      for (let index = 0; index < count; index += 1) {
        const angle = (Math.PI * 2 * index) / count + Math.random() * 0.16;
        const speed = 1.1 + Math.random() * 2.2;
        sparks.push({
          x: centerX,
          y: centerY,
          previousX: centerX,
          previousY: centerY,
          velocityX: Math.cos(angle) * speed,
          velocityY: Math.sin(angle) * speed,
          age: 0,
          lifetime: 46 + Math.floor(Math.random() * 42),
          size: 0.8 + Math.random() * 1.7,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    };

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      if (time - lastBurst > 1550 + Math.random() * 700) {
        burst();
        lastBurst = time;
      }
      sparks = sparks.filter((spark) => spark.age < spark.lifetime);
      for (const spark of sparks) {
        spark.previousX = spark.x;
        spark.previousY = spark.y;
        spark.x += spark.velocityX;
        spark.y += spark.velocityY;
        spark.velocityX *= 0.987;
        spark.velocityY = spark.velocityY * 0.987 + 0.025;
        spark.age += 1;
        context.globalAlpha = Math.max(0, 0.72 * (1 - spark.age / spark.lifetime));
        context.strokeStyle = spark.color;
        context.lineWidth = spark.size;
        context.beginPath();
        context.moveTo(spark.previousX, spark.previousY);
        context.lineTo(spark.x, spark.y);
        context.stroke();
        context.fillStyle = spark.color;
        context.beginPath();
        context.arc(spark.x, spark.y, spark.size * 0.72, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
      animationFrame = window.requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    animationFrame = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
    };
  }, [path]);

  if (path.startsWith("/admin")) return null;
  return <canvas ref={canvasRef} className="new-year-fireworks" aria-hidden="true"/>;
}
