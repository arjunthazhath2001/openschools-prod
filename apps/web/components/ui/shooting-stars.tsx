"use client";
import React, { useEffect, useRef } from "react";

interface ShootingStar {
  x: number;
  y: number;
  len: number;
  speed: number;
  size: number;
  waitTime: number;
  active: boolean;
  activatedAt: number;
  color: string;
}

interface ShootingStarsProps {
  minSpeed?: number;
  maxSpeed?: number;
  minDelay?: number;
  maxDelay?: number;
  starColor?: string;
  trailColor?: string;
  starWidth?: number;
  starHeight?: number;
  className?: string;
}

const getRandomStartPoint = (width: number, height: number, angle: number) => {
  const slope = Math.tan((angle * Math.PI) / 180);
  const b = height / 2 - slope * (width / 2);
  const startX = -b / slope;
  const startY = 0;
  return { startX, startY };
};

export const ShootingStars: React.FC<ShootingStarsProps> = ({
  minSpeed = 10,
  maxSpeed = 30,
  minDelay = 1200,
  maxDelay = 4200,
  starColor = "#9E00FF",
  trailColor = "#2EB9DF",
  starWidth = 10,
  starHeight = 1,
  className = "",
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const starsRef = useRef<ShootingStar[]>([]);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const createStar = (): ShootingStar => {
      const angle = -45;
      const { startX, startY } = getRandomStartPoint(svg.clientWidth, svg.clientHeight, angle);
      return {
        x: startX,
        y: startY,
        len: Math.random() * 80 + 40,
        speed: Math.random() * (maxSpeed - minSpeed) + minSpeed,
        size: Math.random() * 1 + 0.5,
        waitTime: Date.now() + Math.random() * (maxDelay - minDelay) + minDelay,
        active: false,
        activatedAt: 0,
        color: starColor,
      };
    };

    const moveStars = () => {
      const now = Date.now();
      const stars = starsRef.current;

      // Activate waiting stars
      stars.forEach((star) => {
        if (!star.active && now >= star.waitTime) {
          star.active = true;
          star.activatedAt = now;
        }
      });

      // Update SVG elements
      const svgEl = svgRef.current;
      if (!svgEl) return;

      // Clear existing lines
      while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);

      const toRemove: number[] = [];
      stars.forEach((star, i) => {
        if (!star.active) return;

        const elapsed = (now - star.activatedAt) / 1000;
        const dx = Math.cos(-45 * (Math.PI / 180)) * star.speed * elapsed * 60;
        const dy = Math.sin(-45 * (Math.PI / 180)) * star.speed * elapsed * 60;

        const x1 = star.x + dx;
        const y1 = star.y + dy;
        const x2 = x1 - Math.cos(-45 * (Math.PI / 180)) * star.len;
        const y2 = y1 - Math.sin(-45 * (Math.PI / 180)) * star.len;

        if (x1 > svgEl.clientWidth + 100 || y1 > svgEl.clientHeight + 100) {
          toRemove.push(i);
          return;
        }

        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", String(x1));
        line.setAttribute("y1", String(y1));
        line.setAttribute("x2", String(x2));
        line.setAttribute("y2", String(y2));
        line.setAttribute("stroke", `url(#grad-${i})`);
        line.setAttribute("stroke-width", String(star.size));
        line.setAttribute("stroke-linecap", "round");

        const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
        const grad = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
        grad.setAttribute("id", `grad-${i}`);
        grad.setAttribute("x1", "0%");
        grad.setAttribute("y1", "0%");
        grad.setAttribute("x2", "100%");
        grad.setAttribute("y2", "100%");

        const stop1 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
        stop1.setAttribute("offset", "0%");
        stop1.setAttribute("stop-color", trailColor);
        stop1.setAttribute("stop-opacity", "0");

        const stop2 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
        stop2.setAttribute("offset", "100%");
        stop2.setAttribute("stop-color", starColor);
        stop2.setAttribute("stop-opacity", "1");

        grad.appendChild(stop1);
        grad.appendChild(stop2);
        defs.appendChild(grad);
        svgEl.appendChild(defs);
        svgEl.appendChild(line);
      });

      // Remove off-screen stars and replace
      toRemove.reverse().forEach((i) => {
        starsRef.current.splice(i, 1);
        starsRef.current.push(createStar());
      });

      frameRef.current = requestAnimationFrame(moveStars);
    };

    // Initialize 20 stars
    starsRef.current = Array.from({ length: 20 }, createStar);
    frameRef.current = requestAnimationFrame(moveStars);

    return () => cancelAnimationFrame(frameRef.current);
  }, [minSpeed, maxSpeed, minDelay, maxDelay, starColor, trailColor]);

  return (
    <svg
      ref={svgRef}
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
    />
  );
};
