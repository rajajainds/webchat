import { useEffect, useRef } from "react";
import { useTheme } from "../ThemeContext.jsx";

const ACCENT_RGB = "99, 102, 241";
const ACCENT2_RGB = "56, 189, 248";

export default function AuthBackdrop() {
  const { mode } = useTheme();
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const isDark = mode === "dark";
    let rafId = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let nodes = [];
    let packets = [];
    const mouse = { x: -9999, y: -9999 };

    function init() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.max(36, Math.min(82, Math.floor((w * h) / 16500)));
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: 1.8 + Math.random() * 2.2,
        alt: i % 3 === 0,
        pulse: Math.random() * Math.PI * 2,
      }));
      packets = [];
    }

    function onMove(e) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }

    function onLeave() {
      mouse.x = -9999;
      mouse.y = -9999;
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const linkDist = Math.min(170, Math.max(120, w * 0.12));
      const mouseDist = 190;

      for (const n of nodes) {
        if (!reducedMotion) {
          n.x += n.vx;
          n.y += n.vy;
          n.pulse += 0.03;
          if (n.x < -20) n.x = w + 20;
          if (n.x > w + 20) n.x = -20;
          if (n.y < -20) n.y = h + 20;
          if (n.y > h + 20) n.y = -20;

          const dx = mouse.x - n.x;
          const dy = mouse.y - n.y;
          const d = Math.hypot(dx, dy);
          if (d > 1 && d < mouseDist) {
            const force = (1 - d / mouseDist) * 0.015;
            n.x += dx * force;
            n.y += dy * force;
          }
        }
      }

      const pairs = [];
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < linkDist) {
            const alpha = (1 - dist / linkDist) * (isDark ? 0.36 : 0.28);
            const col = a.alt || b.alt ? ACCENT2_RGB : ACCENT_RGB;
            ctx.strokeStyle = `rgba(${col}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
            if (pairs.length < 60 && dist > 45) pairs.push([a, b, col]);
          }
        }

        const md = Math.hypot(mouse.x - a.x, mouse.y - a.y);
        if (md < mouseDist) {
          const alpha = (1 - md / mouseDist) * (isDark ? 0.55 : 0.42);
          ctx.strokeStyle = `rgba(${ACCENT2_RGB}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }

      if (!reducedMotion && pairs.length > 0 && packets.length < 14 && Math.random() < 0.08) {
        const [a, b, col] = pairs[Math.floor(Math.random() * pairs.length)];
        packets.push({ a, b, t: 0, speed: 0.015 + Math.random() * 0.02, col });
      }

      for (let i = packets.length - 1; i >= 0; i--) {
        const p = packets[i];
        p.t += p.speed;
        if (p.t >= 1) {
          packets.splice(i, 1);
          continue;
        }
        const px = p.a.x + (p.b.x - p.a.x) * p.t;
        const py = p.a.y + (p.b.y - p.a.y) * p.t;
        const glow = ctx.createRadialGradient(px, py, 0, px, py, 9);
        glow.addColorStop(0, `rgba(${p.col}, ${isDark ? 0.95 : 0.85})`);
        glow.addColorStop(1, `rgba(${p.col}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isDark ? "#ffffff" : `rgb(${p.col})`;
        ctx.beginPath();
        ctx.arc(px, py, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const n of nodes) {
        const col = n.alt ? ACCENT2_RGB : ACCENT_RGB;
        const glowAlpha = (isDark ? 0.25 : 0.18) + Math.sin(n.pulse) * 0.08;
        ctx.fillStyle = `rgba(${col}, ${glowAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${col}, ${isDark ? 0.9 : 0.78})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    init();

    function frame() {
      draw();
      if (!reducedMotion) rafId = requestAnimationFrame(frame);
    }

    frame();
    window.addEventListener("resize", init);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", init);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, [mode]);

  return (
    <div className="auth-backdrop" aria-hidden="true">
      <div className="ambient-orb orb-1" />
      <div className="ambient-orb orb-2" />
      <canvas ref={canvasRef} className="auth-canvas" />
    </div>
  );
}
