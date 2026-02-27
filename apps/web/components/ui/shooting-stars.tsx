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
}

interface ShootingStarsProps {
  minSpeed?: number;
  maxSpeed?: number;
  minDelay?: number;
  maxDelay?: number;
  starColor?: string;
  trailColor?: string;
  count?: number;
  className?: string;
}

// 45° = top-left → bottom-right
const ANGLE_RAD = (45 * Math.PI) / 180;
const COS = Math.cos(ANGLE_RAD); // ~0.707
const SIN = Math.sin(ANGLE_RAD); // ~0.707

export const ShootingStars: React.FC<ShootingStarsProps> = ({
  minSpeed = 10,
  maxSpeed = 30,
  minDelay = 1200,
  maxDelay = 4200,
  starColor = "#9E00FF",
  trailColor = "#2EB9DF",
  count = 20,
  className = "",
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const starsRef = useRef<ShootingStar[]>([]);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const createStar = (): ShootingStar => {
      const w = svg.clientWidth;
      const h = svg.clientHeight;
      // Randomise starting x across the full top edge (some start off-screen left)
      const startX = Math.random() * (w + h) - h;
      return {
        x: startX,
        y: -10,
        len: Math.random() * 80 + 40,
        speed: Math.random() * (maxSpeed - minSpeed) + minSpeed,
        size: Math.random() * 1 + 0.5,
        waitTime: Date.now() + Math.random() * (maxDelay - minDelay) + minDelay,
        active: false,
        activatedAt: 0,
      };
    };

    const moveStars = () => {
      const now = Date.now();
      const svgEl = svgRef.current;
      if (!svgEl) return;

      const w = svgEl.clientWidth;
      const h = svgEl.clientHeight;
      const stars = starsRef.current;

      // Activate waiting stars
      stars.forEach((star) => {
        if (!star.active && now >= star.waitTime) {
          star.active = true;
          star.activatedAt = now;
        }
      });

      // Clear SVG
      while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);

      const toRemove: number[] = [];

      stars.forEach((star, i) => {
        if (!star.active) return;

        const elapsed = (now - star.activatedAt) / 1000;
        const dist = star.speed * elapsed * 60;

        // Tip of the shooting star (leading point)
        const x1 = star.x + COS * dist;
        const y1 = star.y + SIN * dist;
        // Tail (trailing point)
        const x2 = x1 - COS * star.len;
        const y2 = y1 - SIN * star.len;

        if (x1 > w + 200 || y1 > h + 200) {
          toRemove.push(i);
          return;
        }

        // gradientUnits="userSpaceOnUse" so gradient follows the actual line direction
        const gradId = `sg-${i}`;
        const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
        const grad = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
        grad.setAttribute("id", gradId);
        grad.setAttribute("gradientUnits", "userSpaceOnUse");
        grad.setAttribute("x1", String(x2));
        grad.setAttribute("y1", String(y2));
        grad.setAttribute("x2", String(x1));
        grad.setAttribute("y2", String(y1));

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

        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", String(x1));
        line.setAttribute("y1", String(y1));
        line.setAttribute("x2", String(x2));
        line.setAttribute("y2", String(y2));
        line.setAttribute("stroke", `url(#${gradId})`);
        line.setAttribute("stroke-width", String(star.size));
        line.setAttribute("stroke-linecap", "round");
        svgEl.appendChild(line);
      });

      // Replace off-screen stars
      toRemove.reverse().forEach((i) => {
        starsRef.current.splice(i, 1);
        starsRef.current.push(createStar());
      });

      frameRef.current = requestAnimationFrame(moveStars);
    };

    starsRef.current = Array.from({ length: count }, createStar);
    frameRef.current = requestAnimationFrame(moveStars);

    return () => cancelAnimationFrame(frameRef.current);
  }, [minSpeed, maxSpeed, minDelay, maxDelay, starColor, trailColor, count]);

  return (
    <svg
      ref={svgRef}
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
    />
  );
};
