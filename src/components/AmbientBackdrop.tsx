"use client";

import { useEffect, useRef } from "react";

interface BgParticle {
  x: number;
  y: number;
  z: number;
  vz: number;
  r: number;
  alpha: number;
  phase: number;
  color: string;
}

interface FgMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  color: string;
}

export function AmbientBackdrop() {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const bgCanvas = bgCanvasRef.current;
    const fgCanvas = fgCanvasRef.current;
    if (!bgCanvas || !fgCanvas) return;

    const bgCtx = bgCanvas.getContext("2d");
    const fgCtx = fgCanvas.getContext("2d");
    if (!bgCtx || !fgCtx) return;

    const FOV = 420;
    const MAX_Z = 950;
    const palette = [
      "rgba(235, 200, 140, ",
      "rgba(225, 178, 198, ",
      "rgba(186, 170, 224, ",
      "rgba(246, 238, 228, ",
    ];

    const pointer = { targetX: 0, targetY: 0, x: 0, y: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      pointer.targetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointer.targetY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener("pointermove", handlePointerMove);

    const spawn3D = (randomZ: boolean): BgParticle => ({
      x: (Math.random() - 0.5) * window.innerWidth * 1.9,
      y: (Math.random() - 0.5) * window.innerHeight * 1.9,
      z: randomZ ? Math.random() * MAX_Z : MAX_Z,
      vz: 0.45 + Math.random() * 0.7,
      r: 0.9 + Math.random() * 1.7,
      alpha: 0.22 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      color: palette[Math.floor(Math.random() * palette.length)],
    });

    let bgParticles: BgParticle[] = [];
    let fgMotes: FgMote[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      bgCanvas.width = Math.floor(w * dpr);
      bgCanvas.height = Math.floor(h * dpr);
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      fgCanvas.width = Math.floor(w * dpr);
      fgCanvas.height = Math.floor(h * dpr);
      fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobile = w < 640;
      bgParticles = Array.from({ length: isMobile ? 42 : 70 }, () => spawn3D(true));
      fgMotes = Array.from({ length: 7 }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.14,
        vy: -(0.12 + Math.random() * 0.2),
        r: 14 + Math.random() * 18,
        alpha: 0.04 + Math.random() * 0.05,
        phase: Math.random() * Math.PI * 2,
        color: i % 2 === 0 ? "rgba(235, 200, 140, " : "rgba(220, 175, 205, ",
      }));
    };

    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    let t = 0;

    const tick = () => {
      t += 0.016;
      const w = window.innerWidth;
      const h = window.innerHeight;

      pointer.x += (pointer.targetX + Math.sin(t * 0.35) * 0.1 - pointer.x) * 0.045;
      pointer.y += (pointer.targetY + Math.cos(t * 0.28) * 0.08 - pointer.y) * 0.045;

      bgCtx.clearRect(0, 0, w, h);

      // Volumetric mist ribbons (radial-softened strokes without expensive per-frame CSS blur filter)
      const ribbons = [
        { yBase: h * 0.32, amp: h * 0.055, thick: h * 0.22, speed: 0.2, color: "rgba(130, 102, 178, 0.032)" },
        { yBase: h * 0.5, amp: h * 0.075, thick: h * 0.24, speed: -0.16, color: "rgba(178, 120, 152, 0.028)" },
      ];
      for (let r = 0; r < ribbons.length; r++) {
        const rb = ribbons[r];
        bgCtx.save();
        bgCtx.beginPath();
        for (let i = 0; i <= 10; i++) {
          const u = i / 10;
          const x = u * w;
          const y =
            rb.yBase +
            pointer.y * (14 + r * 6) +
            Math.sin(u * Math.PI * 2 + t * rb.speed + r) * rb.amp;
          if (i === 0) bgCtx.moveTo(x, y);
          else bgCtx.lineTo(x, y);
        }
        bgCtx.lineWidth = rb.thick;
        bgCtx.lineCap = "round";
        bgCtx.strokeStyle = rb.color;
        bgCtx.stroke();
        bgCtx.restore();
      }

      // 3D Z-projected particles
      const cx = w * 0.5 + pointer.x * 24;
      const cy = h * 0.46 + pointer.y * 18;
      for (let i = 0; i < bgParticles.length; i++) {
        const p = bgParticles[i];
        p.z -= p.vz;
        if (p.z <= 20) {
          bgParticles[i] = spawn3D(false);
          continue;
        }
        const sc = FOV / (FOV + p.z);
        const sx = cx + p.x * sc;
        const sy = cy + p.y * sc;
        if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) continue;
        const depthFade = 1 - p.z / MAX_Z;
        const twinkle = 0.65 + 0.35 * Math.sin(t * 1.8 + p.phase);
        const rad = Math.max(0.6, p.r * sc * 2.1);
        const a = Math.min(0.85, p.alpha * depthFade * twinkle);
        const grad = bgCtx.createRadialGradient(sx, sy, 0, sx, sy, rad * 2.5);
        grad.addColorStop(0, `${p.color}${a.toFixed(3)})`);
        grad.addColorStop(1, `${p.color}0)`);
        bgCtx.fillStyle = grad;
        bgCtx.beginPath();
        bgCtx.arc(sx, sy, rad * 2.5, 0, Math.PI * 2);
        bgCtx.fill();
      }

      // Foreground depth-of-field motes
      fgCtx.clearRect(0, 0, w, h);
      for (const m of fgMotes) {
        m.x += m.vx + pointer.x * 0.3;
        m.y += m.vy;
        if (m.y < -40) {
          m.y = h + 40;
          m.x = Math.random() * w;
        }
        const pulse = 0.75 + 0.25 * Math.sin(t * 1.2 + m.phase);
        const a = m.alpha * pulse;
        const grad = fgCtx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
        grad.addColorStop(0, `${m.color}${a.toFixed(3)})`);
        grad.addColorStop(1, `${m.color}0)`);
        fgCtx.fillStyle = grad;
        fgCtx.beginPath();
        fgCtx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        fgCtx.fill();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <>
      <canvas ref={bgCanvasRef} className="bg-canvas" aria-hidden="true" />
      <div className="backdrop" aria-hidden="true">
        <div className="wash wash--lavender" />
        <div className="wash wash--plum" />
        <div className="wash wash--warmth" />
        <div className="vignette" />
      </div>
      <canvas ref={fgCanvasRef} className="fg-canvas" aria-hidden="true" />
    </>
  );
}
