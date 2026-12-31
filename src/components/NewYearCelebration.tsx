import React, { useEffect, useRef, useState } from 'react';

interface NewYearCelebrationProps {
  onComplete: () => void;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  hueColor: string;
  trail: Array<{ x: number; y: number }>;
  scale: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
  gravity: number;
  drag: number;
  twinkle: boolean;
}

interface FlashHalo {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

const TOTAL_SEQUENCE_MS = 11200;

const FIREWORK_PALETTES = [
  ['#F7D97E', '#F2B544', '#FFF4CE'], // Champagne Gold
  ['#FFE6A3', '#F59E0B', '#FDE68A'], // Warm Amber Gold
  ['#F6AD7B', '#F5D061', '#FFF1E6'], // Rose Gold
  ['#5EEAD4', '#F5D061', '#E0F2FE'], // Teal & Gold
  ['#FCA5A5', '#FDE047', '#FFFBEB'], // Crimson & Gold
];

export const NewYearCelebration: React.FC<NewYearCelebrationProps> = ({ onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [isExiting, setIsExiting] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    try {
      return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    } catch {
      return false;
    }
  });

  // Track reduced-motion preference changes
  useEffect(() => {
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onChange = () => setReducedMotion(mq.matches);
      mq.addEventListener?.('change', onChange);
      return () => mq.removeEventListener?.('change', onChange);
    } catch {
      return undefined;
    }
  }, []);

  // Wall-clock timeline ticker (resumes cleanly without restarting on background/orientation change)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = Date.now() - startTimeRef.current;
      setElapsedMs(next);
      if (next >= TOTAL_SEQUENCE_MS + 600) {
        window.clearInterval(timer);
      }
    }, 80);
    return () => window.clearInterval(timer);
  }, []);

  // Realistic HTML5 Canvas Fireworks Simulation
  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const halos: FlashHalo[] = [];

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const launchRocket = (targetXRatio?: number, targetYRatio?: number, scale = 1, goldBias = false) => {
      const palette = goldBias
        ? FIREWORK_PALETTES[0]
        : FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
      const startX = width * (0.18 + Math.random() * 0.64);
      const targetX = targetXRatio !== undefined ? width * targetXRatio : startX + (Math.random() - 0.5) * width * 0.16;
      const targetY = targetYRatio !== undefined ? height * targetYRatio : height * (0.16 + Math.random() * 0.24);
      const distY = height - targetY;
      const flightFrames = 36 + Math.random() * 14;
      const gravity = 0.085;
      const vy = -(distY / flightFrames + 0.5 * gravity * flightFrames);
      const vx = (targetX - startX) / flightFrames;

      rockets.push({
        x: startX,
        y: height + 10,
        vx,
        vy,
        targetY,
        hueColor: palette[0],
        trail: [],
        scale,
      });
    };

    const explodeAt = (x: number, y: number, scale: number, palette: string[]) => {
      halos.push({
        x,
        y,
        radius: 4,
        maxRadius: 68 * scale,
        alpha: 0.42,
        color: palette[0],
      });

      const count = Math.round((68 + Math.random() * 34) * scale);
      for (let i = 0; i < count; i++) {
        // 3D spherical distribution projected onto 2D
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = (2.2 + Math.random() * 4.4) * scale * (0.65 + 0.35 * Math.sin(phi));
        const color = palette[Math.floor(Math.random() * palette.length)];

        sparks.push({
          x,
          y,
          vx: Math.cos(theta) * Math.sin(phi) * speed,
          vy: Math.sin(theta) * Math.sin(phi) * speed * 0.85,
          alpha: 1,
          decay: 0.008 + Math.random() * 0.011,
          size: (1.2 + Math.random() * 1.6) * Math.max(0.85, scale * 0.9),
          color,
          gravity: 0.042 + Math.random() * 0.018,
          drag: 0.968 + Math.random() * 0.012,
          twinkle: Math.random() > 0.55,
        });
      }

      // Secondary inner golden core
      const coreCount = Math.round(18 * scale);
      for (let i = 0; i < coreCount; i++) {
        const angle = (Math.PI * 2 * i) / coreCount + Math.random() * 0.2;
        const speed = (1.1 + Math.random() * 1.6) * scale;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.016 + Math.random() * 0.012,
          size: 1.5,
          color: '#FFF9E2',
          gravity: 0.03,
          drag: 0.96,
          twinkle: false,
        });
      }
    };

    let lastLaunchAt = 0;
    let grandFinaleFired = false;
    let introFired = false;

    const tick = () => {
      const elapsed = Date.now() - startTimeRef.current;

      // Translucent dark-sky clear for natural glowing spark trails
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(5, 8, 20, 0.22)';
      ctx.fillRect(0, 0, width, height);

      // Choreographed launches synced with Scenes 2–4
      if (elapsed >= 3200 && !introFired) {
        introFired = true;
        launchRocket(0.28, 0.28, 0.9, true);
      }
      if (elapsed >= 5100 && !grandFinaleFired) {
        grandFinaleFired = true;
        launchRocket(0.5, 0.22, 1.35, true);
        window.setTimeout(() => launchRocket(0.25, 0.26, 1.05, false), 220);
        window.setTimeout(() => launchRocket(0.76, 0.25, 1.1, true), 420);
      }
      if (elapsed >= 5400 && elapsed < 11000 && elapsed - lastLaunchAt > 780) {
        lastLaunchAt = elapsed;
        launchRocket(undefined, undefined, 0.85 + Math.random() * 0.45, Math.random() > 0.45);
      }

      ctx.globalCompositeOperation = 'lighter';

      // Update atmospheric burst halos
      for (let i = halos.length - 1; i >= 0; i--) {
        const h = halos[i];
        h.radius += (h.maxRadius - h.radius) * 0.14;
        h.alpha *= 0.89;
        if (h.alpha <= 0.01) {
          halos.splice(i, 1);
          continue;
        }
        const grad = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.radius);
        grad.addColorStop(0, `${h.color}55`);
        grad.addColorStop(0.5, `${h.color}1A`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Update ascending rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.085;

        // Draw glowing tail
        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          const ratio = (t + 1) / r.trail.length;
          ctx.fillStyle = `rgba(255, 224, 145, ${ratio * 0.55})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.8 * ratio, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = '#FFF9E2';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
        ctx.fill();

        if (r.vy >= -0.6 || r.y <= r.targetY) {
          const palette = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
          explodeAt(r.x, r.y, r.scale, palette);
          rockets.splice(i, 1);
        }
      }

      // Update falling sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.vx *= s.drag;
        s.vy = s.vy * s.drag + s.gravity;
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= s.decay;

        if (s.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        const flicker = s.twinkle ? (0.55 + Math.random() * 0.45) : 1;
        ctx.globalAlpha = Math.max(0, s.alpha * flicker);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      rockets.length = 0;
      sparks.length = 0;
      halos.length = 0;
    };
  }, [reducedMotion]);

  const handleContinue = () => {
    if (elapsedMs < TOTAL_SEQUENCE_MS || isExiting) return;
    setIsExiting(true);
    window.setTimeout(() => {
      onComplete();
    }, 360);
  };

  // Scene visibility windows
  const scene1Opacity =
    elapsedMs < 2200 ? Math.min(1, elapsedMs / 900) : Math.max(0, 1 - (elapsedMs - 2200) / 700);
  const scene2Opacity =
    elapsedMs < 2500
      ? 0
      : elapsedMs < 4900
        ? Math.min(1, (elapsedMs - 2500) / 800)
        : Math.max(0, 1 - (elapsedMs - 4900) / 700);
  const scene3Opacity =
    elapsedMs < 5300 ? 0 : Math.min(1, (elapsedMs - 5300) / 900);
  const scene4Opacity =
    elapsedMs < 8200 ? 0 : Math.min(1, (elapsedMs - 8200) / 950);
  const continueVisible = elapsedMs >= TOTAL_SEQUENCE_MS;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between overflow-hidden select-none transition-opacity duration-300 ${
        isExiting ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        height: '100dvh',
        background: 'radial-gradient(circle at 50% 30%, #101B36 0%, #070C1B 60%, #04060F 100%)',
        paddingTop: 'max(1.5rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(1.25rem, env(safe-area-inset-left))',
        paddingRight: 'max(1.25rem, env(safe-area-inset-right))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Happy New Year 2027 Celebration"
    >
      {/* Hardware-accelerated Fireworks Canvas */}
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        />
      )}

      {/* Subtle ambient golden glow for reduced-motion & depth */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(242, 181, 68, 0.10) 0%, rgba(8, 127, 140, 0.05) 40%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      {/* Top spacer */}
      <div className="relative z-10 h-6" />

      {/* Center Stage */}
      <div className="relative z-10 w-full max-w-md flex flex-col items-center justify-center text-center px-3">
        {/* Scene 1: SumNote Branding Introduction */}
        {scene1Opacity > 0.01 && (
          <div
            className="absolute inset-x-0 flex flex-col items-center justify-center transition-transform duration-1000"
            style={{
              opacity: scene1Opacity,
              transform: `scale(${0.96 + Math.min(elapsedMs, 2400) * 0.000025})`,
            }}
          >
            <div className="w-16 h-16 rounded-2xl bg-[#101C33] border border-[#F2B544]/35 shadow-[0_0_32px_rgba(242,181,68,0.18)] flex items-center justify-center mb-4">
              <span className="text-3xl font-bold text-[#F5D061]">₹</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-wide text-[#FAFAF7]">
              SumNote
            </h1>
            <div className="mt-2 h-px w-14 bg-gradient-to-r from-transparent via-[#F2B544]/70 to-transparent" />
          </div>
        )}

        {/* Scene 2: A new year. A fresh beginning. */}
        {scene2Opacity > 0.01 && (
          <div
            className="absolute inset-x-0 flex flex-col items-center justify-center px-4"
            style={{
              opacity: scene2Opacity,
              transform: `translateY(${Math.max(0, 10 - (elapsedMs - 2500) * 0.006)}px)`,
            }}
          >
            <p className="text-lg sm:text-2xl font-medium tracking-wide text-[#FAFAF7]/95 leading-relaxed">
              A new year. A fresh beginning.
            </p>
          </div>
        )}

        {/* Scenes 3 & 4: HAPPY NEW YEAR 2027 + Personalized Wishes */}
        {scene3Opacity > 0.01 && (
          <div
            className="flex flex-col items-center justify-center"
            style={{
              opacity: scene3Opacity,
              transform: `scale(${0.94 + Math.min(1, (elapsedMs - 5300) / 1800) * 0.06})`,
            }}
          >
            <p className="text-xs sm:text-sm font-semibold tracking-[0.28em] uppercase text-[#F5D061]/90 mb-2">
              HAPPY NEW YEAR
            </p>
            <div
              className="font-extrabold tracking-tight leading-none"
              style={{
                fontSize: 'clamp(4rem, 18vw, 6.25rem)',
                background: 'linear-gradient(180deg, #FFF5D1 0%, #F5CE5B 48%, #D99B26 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 6px 24px rgba(242, 181, 68, 0.28))',
              }}
            >
              2027
            </div>

            {/* Scene 4: Personalized Wishes */}
            <div
              className="mt-7 space-y-2.5 max-w-xs sm:max-w-sm transition-opacity duration-700"
              style={{
                opacity: scene4Opacity,
                transform: `translateY(${Math.max(0, 8 - Math.max(0, elapsedMs - 8200) * 0.008)}px)`,
              }}
            >
              <p className="text-sm sm:text-base text-[#E8EAED]/90 font-normal leading-relaxed">
                Wishing you happiness, success and prosperity.
              </p>
              <p className="text-sm sm:text-base text-[#F5D061] font-medium tracking-wide pt-1">
                With love, Roopak
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Scene 5: Continue to SumNote Button (hidden until sequence finishes) */}
      <div className="relative z-10 w-full max-w-xs flex justify-center min-h-[52px]">
        <button
          type="button"
          onClick={handleContinue}
          disabled={!continueVisible}
          tabIndex={continueVisible ? 0 : -1}
          aria-hidden={!continueVisible}
          className={`w-full py-3 px-6 rounded-lg font-sans font-medium text-sm tracking-normal transition-all duration-700 ${
            continueVisible
              ? 'opacity-100 translate-y-0 bg-[#FAFAF7] text-[#172033] hover:bg-white active:scale-[0.99] shadow-lg'
              : 'opacity-0 translate-y-3 pointer-events-none'
          }`}
        >
          Continue to SumNote
        </button>
      </div>
    </div>
  );
};
