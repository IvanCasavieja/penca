"use client";

import { useEffect, useRef } from "react";

const PALETTE = ["#dfa23a", "#eec27e", "#1f7fc4", "#7cc5ec", "#ffffff", "#17527d"];

interface Particle {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  angle: number;
  spin: number;
  sway: number;
  swaySpeed: number;
  shape: "ribbon" | "dot";
  color: string;
  alpha: number;
}

export default function ConfettiCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles: Particle[] = [];
    let raf = 0;

    function initParticles() {
      const count = Math.round(Math.min(90, Math.max(46, width / 16)));
      particles = Array.from({ length: count }, () => {
        const depth = 0.45 + Math.random() * 0.85;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          size: (3 + Math.random() * 4) * depth,
          speed: (0.35 + Math.random() * 0.9) * depth,
          drift: (Math.random() - 0.5) * 0.3,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.045,
          sway: Math.random() * Math.PI * 2,
          swaySpeed: 0.008 + Math.random() * 0.018,
          shape: Math.random() < 0.72 ? "ribbon" : "dot",
          color: PALETTE[(Math.random() * PALETTE.length) | 0],
          alpha: 0.5 + Math.random() * 0.4,
        };
      });
    }

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        if (p.shape === "ribbon") {
          ctx.fillRect(-p.size / 2, -p.size * 0.85, p.size, p.size * 1.7);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    function tick() {
      for (const p of particles) {
        p.y += p.speed;
        p.sway += p.swaySpeed;
        p.x += p.drift + Math.sin(p.sway) * 0.35;
        p.angle += p.spin;
        if (p.y > height + 14) {
          p.y = -14;
          p.x = Math.random() * width;
        }
        if (p.x < -14) p.x = width + 14;
        else if (p.x > width + 14) p.x = -14;
      }
      draw();
      raf = requestAnimationFrame(tick);
    }

    function resize() {
      if (!canvas) return;
      const rect = canvas.parentElement!.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles();
      draw();
    }

    resize();
    if (!reduceMotion) raf = requestAnimationFrame(tick);

    let resizeTimer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      clearTimeout(resizeTimer);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
