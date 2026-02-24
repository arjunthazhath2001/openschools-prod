"use client";

import { useEffect, useRef } from "react";

type Star = { x: number; y: number; size: number; opacity: number; speed: number };

export default function StarBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let stars: Star[] = [];

    function resize() {
      canvas!.width  = window.innerWidth;
      canvas!.height = window.innerHeight;
      const count = Math.floor((canvas!.width * canvas!.height) / 8000);
      stars = Array.from({ length: count }, () => ({
        x:       Math.random() * canvas!.width,
        y:       Math.random() * canvas!.height,
        size:    Math.random() * 1.5 + 0.5,
        opacity: Math.random() * 0.6 + 0.1,
        speed:   Math.random() * 0.15 + 0.02,
      }));
    }

    function draw() {
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      for (const star of stars) {
        star.y -= star.speed;
        if (star.y < -2) { star.y = canvas!.height + 2; star.x = Math.random() * canvas!.width; }
        const twinkle = Math.sin(Date.now() * 0.001 + star.x) * 0.15;
        ctx!.beginPath();
        ctx!.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx!.fillStyle = `rgba(180, 200, 255, ${star.opacity + twinkle})`;
        ctx!.fill();
      }
      animationId = requestAnimationFrame(draw);
    }

    resize();
    draw();
    window.addEventListener("resize", resize);
    return () => { cancelAnimationFrame(animationId); window.removeEventListener("resize", resize); };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none" style={{ zIndex: 0, opacity: 0.6 }} />;
}
