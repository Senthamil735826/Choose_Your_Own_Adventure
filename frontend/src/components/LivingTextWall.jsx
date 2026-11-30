import { useEffect, useRef } from "react";
import { useSettings } from "../context/SettingsContext.jsx";

/** Deterministic seeded PRNG — ensures stable layout across re-renders */
function mulberry32(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function LivingTextWall() {
  const canvasRef = useRef(null);
  const { settings } = useSettings();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    let rafId = null;
    let width = 0;
    let height = 0;
    let dpr = 1;

    let offscreenCanvas = null;
    let gridData = null; // { cols, rows, digits }

    // Fast and smooth pointer tracking: eliminates stepping jitter while remaining instant
    const ptr = {
      x: -9999,
      y: -9999,
      targetX: -9999,
      targetY: -9999,
      active: false,
      intensity: 0,
    };

    // Active click glow waves
    const waves = [];

    // Extra-small binary layout parameters (tightly packed continuous rows)
    const FONT_SIZE = 5;
    const FONT_SPEC = `400 ${FONT_SIZE}px Consolas, ui-monospace, "SF Mono", Menlo, monospace`;
    const ROW_H = 7;
    const COL_W = 4;
    // Tight GitHub-style text hover radius (covers nearby digits with zero blur blob)
    const HOVER_RAD = 32;
    const HOVER_RAD_SQ = HOVER_RAD * HOVER_RAD;

    /* ── Pre-render static base wall ──────────────────────────────── */
    const buildGrid = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cols = Math.ceil(width / COL_W) + 1;
      const rows = Math.ceil(height / ROW_H) + 1;
      const total = cols * rows;

      const digits = new Array(total);
      const rng = mulberry32(0xc0ffee42);

      for (let r = 0; r < rows; r++) {
        const y = r * ROW_H + ROW_H * 0.5;
        const rowOffset = r * cols;
        for (let c = 0; c < cols; c++) {
          const x = c * COL_W;
          digits[rowOffset + c] = {
            t: rng() > 0.5 ? "1" : "0",
            x,
            y,
            cx: x + COL_W * 0.5,
            a: 0.045 + rng() * 0.035,
          };
        }
      }

      gridData = { cols, rows, digits };

      // Pre-bake all static digits onto an offscreen canvas for instant 0.05ms blits
      offscreenCanvas = document.createElement("canvas");
      offscreenCanvas.width = canvas.width;
      offscreenCanvas.height = canvas.height;
      const offCtx = offscreenCanvas.getContext("2d");
      if (!offCtx) return;

      offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      offCtx.font = FONT_SPEC;
      offCtx.textBaseline = "middle";

      const isLight = settings.theme === "light";
      const basePrefix = isLight ? "rgba(36,41,47," : "rgba(139,148,158,";

      for (let i = 0; i < total; i++) {
        const d = digits[i];
        offCtx.fillStyle = `${basePrefix}${d.a})`;
        offCtx.fillText(d.t, d.x, d.y);
      }
    };

    /* ── High-performance Frame Render ────────────────────────────── */
    const drawFrame = () => {
      if (!gridData || !offscreenCanvas) return;
      const reduced = motionQuery.matches || !settings.animationsEnabled;
      const isLight = settings.theme === "light";
      const now = performance.now();

      // Blit entire static wall in a single GPU operation
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(offscreenCanvas, 0, 0, width, height);

      // Instantaneous pointer tracking: zero lag or interpolation delay
      if (ptr.active && !reduced) {
        ptr.x = ptr.targetX;
        ptr.y = ptr.targetY;
      }

      // Smooth intensity transition for hover
      const targetIntensity = ptr.active && !reduced ? 1 : 0;
      ptr.intensity += (targetIntensity - ptr.intensity) * 0.35;

      // Prune expired waves
      if (reduced) {
        waves.length = 0;
      } else {
        for (let i = waves.length - 1; i >= 0; i--) {
          if (now - waves[i].t0 > waves[i].dur) {
            waves.splice(i, 1);
          }
        }
      }

      const hasHover = !reduced && ptr.intensity > 0.01;
      const hasWaves = !reduced && waves.length > 0;

      if (!hasHover && !hasWaves) return;

      const { cols, rows, digits } = gridData;
      ctx.font = FONT_SPEC;
      ctx.textBaseline = "middle";

      // 1. Soft Hover Glow — subtly brighten digits nearest cursor with tight smooth falloff
      const hoverLit = new Map();
      if (hasHover) {
        const minC = Math.max(0, Math.floor((ptr.x - HOVER_RAD) / COL_W));
        const maxC = Math.min(cols - 1, Math.ceil((ptr.x + HOVER_RAD) / COL_W));
        const minR = Math.max(0, Math.floor((ptr.y - HOVER_RAD) / ROW_H));
        const maxR = Math.min(rows - 1, Math.ceil((ptr.y + HOVER_RAD) / ROW_H));

        for (let r = minR; r <= maxR; r++) {
          const rowOffset = r * cols;
          for (let c = minC; c <= maxC; c++) {
            const idx = rowOffset + c;
            const d = digits[idx];
            const dx = d.cx - ptr.x;
            const dy = d.y - ptr.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < HOVER_RAD_SQ) {
              const normDist = Math.sqrt(distSq) / HOVER_RAD;
              const falloff = 1 - normDist;
              // Smooth quadratic falloff: soft luminous core with smooth dropoff
              const intensity = falloff * falloff * ptr.intensity;
              if (intensity > 0.02) {
                hoverLit.set(idx, intensity);
              }
            }
          }
        }
      }

      // 2. Click-triggered Glow Waves — outward propagating ring wave
      const waveLit = new Map();
      if (hasWaves) {
        for (let wIdx = 0; wIdx < waves.length; wIdx++) {
          const w = waves[wIdx];
          const elapsed = now - w.t0;
          if (elapsed < 0 || elapsed > w.dur) continue;

          const progress = elapsed / w.dur;
          const currentR = progress * w.maxR;
          const fade = 1 - progress;
          const outerR = currentR + w.ring;

          const minC = Math.max(0, Math.floor((w.x - outerR) / COL_W));
          const maxC = Math.min(cols - 1, Math.ceil((w.x + outerR) / COL_W));
          const minR = Math.max(0, Math.floor((w.y - outerR) / ROW_H));
          const maxR = Math.min(rows - 1, Math.ceil((w.y + outerR) / ROW_H));

          for (let r = minR; r <= maxR; r++) {
            const rowOffset = r * cols;
            for (let c = minC; c <= maxC; c++) {
              const idx = rowOffset + c;
              const d = digits[idx];
              const dx = d.cx - w.x;
              const dy = d.y - w.y;
              const dist = Math.sqrt(dx * dx + dy * dy);
              const diff = Math.abs(dist - currentR);

              if (diff < w.ring) {
                const ringFactor = 1 - diff / w.ring;
                const waveIntensity = ringFactor * ringFactor * fade * 0.52;
                const existing = waveLit.get(idx) || 0;
                waveLit.set(idx, Math.min(1, existing + waveIntensity));
              }
            }
          }
        }
      }

      // Draw Pass A: Crisp GitHub-Style Text Brightening (Zero shadow blur — no blurry blob/circle)
      if (hoverLit.size > 0) {
        ctx.shadowBlur = 0;

        hoverLit.forEach((intensity, idx) => {
          const d = digits[idx];
          // Brighten from dim background up to crisp high-contrast text
          const alpha = Math.min(0.85, d.a + intensity * 0.70);
          ctx.fillStyle = isLight
            ? `rgba(15, 23, 42, ${alpha})`
            : `rgba(240, 246, 252, ${alpha})`;
          ctx.fillText(d.t, d.x, d.y);
        });
      }

      // Draw Pass B: Click-triggered Wave (Gentle expanding glow wave fading outward)
      if (waveLit.size > 0) {
        ctx.shadowColor = isLight ? "rgba(31,111,235,0.32)" : "rgba(88,166,255,0.38)";
        ctx.shadowBlur = 4;
        waveLit.forEach((intensity, idx) => {
          const d = digits[idx];
          const alpha = Math.min(0.52, d.a + intensity * 0.36);
          ctx.fillStyle = isLight
            ? `rgba(31, 111, 235, ${alpha})`
            : `rgba(160, 200, 255, ${alpha})`;
          ctx.fillText(d.t, d.x, d.y);
        });
        ctx.shadowBlur = 0;
      }
    };

    /* ── Animation Loop ───────────────────────────────────────────── */
    const tick = () => {
      drawFrame();
      if (!motionQuery.matches && settings.animationsEnabled) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (rafId) return;
      if (!motionQuery.matches && settings.animationsEnabled) {
        rafId = requestAnimationFrame(tick);
      }
    };

    /* ── Event Listeners ──────────────────────────────────────────── */
    const onMove = (e) => {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.targetX = e.clientX;
      ptr.targetY = e.clientY;
      ptr.active = true;
    };

    const onLeave = () => {
      ptr.active = false;
    };

    const onDown = (e) => {
      if (motionQuery.matches || !settings.animationsEnabled) return;
      waves.push({
        x: e.clientX,
        y: e.clientY,
        t0: performance.now(),
        maxR: 260,
        ring: 55,
        dur: 850,
      });
      if (waves.length > 5) waves.shift();
    };

    const onMotionChange = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      drawFrame();
      startLoop();
    };

    /* ── Mount ────────────────────────────────────────────────────── */
    buildGrid();
    drawFrame();
    startLoop();

    window.addEventListener("resize", buildGrid);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown, { passive: true });
    motionQuery.addEventListener("change", onMotionChange);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", buildGrid);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      motionQuery.removeEventListener("change", onMotionChange);
    };
  }, [settings.animationsEnabled, settings.theme]);

  return (
    <canvas
      ref={canvasRef}
      className="living-text-wall"
      aria-hidden="true"
    />
  );
}

export default LivingTextWall;
