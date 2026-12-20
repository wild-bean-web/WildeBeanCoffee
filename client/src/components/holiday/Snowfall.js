"use client";

import { useEffect, useRef } from "react";

const PAUSE_KEY = "holidaySnowPaused";

function flakeCount() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 40;
  if (window.matchMedia("(max-width: 767px)").matches) return 70;
  if (window.matchMedia("(max-width: 1023px)").matches) return 110;
  return 160;
}

export function readSnowPaused() {
  try {
    return localStorage.getItem(PAUSE_KEY) === "true";
  } catch {
    return false;
  }
}

export function writeSnowPaused(paused) {
  try {
    localStorage.setItem(PAUSE_KEY, paused ? "true" : "false");
  } catch {
    // The canvas still follows the in-memory choice for this visit.
  }
  window.dispatchEvent(new Event("holiday-snow-preference"));
}

export default function Snowfall() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const context = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let flakes = [];
    let frame = 0;
    let running = true;
    let paused = readSnowPaused();

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const seed = () => {
      const count = flakeCount();
      flakes = Array.from({ length: count }, (_, index) => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 1.4 + (index % 3) * 0.9 + Math.random() * 0.6,
        speed: 0.35 + (index % 3) * 0.25 + Math.random() * 0.15,
        drift: ((index % 5) - 2) * 0.15,
        cream: index % 2 === 0,
      }));
    };

    const draw = () => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      const scrollShift = reduced ? 0 : window.scrollY * 0.02;
      // White flakes with a soft cool-grey rim, so they read on dark photos and on
      // the cream and white page backgrounds alike.
      context.lineWidth = 0.9;
      context.strokeStyle = "rgba(96, 112, 132, 0.5)";
      for (const flake of flakes) {
        context.beginPath();
        context.fillStyle = flake.cream ? "rgba(255, 255, 255, 0.98)" : "rgba(244, 248, 252, 0.98)";
        context.arc(flake.x, flake.y + scrollShift * flake.speed, flake.r, 0, Math.PI * 2);
        context.fill();
        context.stroke();
      }
    };

    const tick = () => {
      if (!running) return;
      if (!paused && !reduced && document.visibilityState === "visible") {
        for (const flake of flakes) {
          flake.y += flake.speed;
          flake.x += flake.drift;
          if (flake.y > canvas.height) flake.y = -4;
          if (flake.x > canvas.width) flake.x = 0;
          if (flake.x < 0) flake.x = canvas.width;
        }
      }
      draw();
      if (!reduced && !paused) frame = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        window.cancelAnimationFrame(frame);
      } else if (!reduced && !paused) {
        frame = window.requestAnimationFrame(tick);
      }
    };

    const onPreference = () => {
      paused = readSnowPaused();
      window.cancelAnimationFrame(frame);
      draw();
      if (!reduced && !paused && document.visibilityState === "visible") {
        frame = window.requestAnimationFrame(tick);
      }
    };

    resize();
    seed();
    draw();
    if (!reduced && !paused) frame = window.requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("holiday-snow-preference", onPreference);

    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("holiday-snow-preference", onPreference);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-40"
      aria-hidden="true"
    />
  );
}
