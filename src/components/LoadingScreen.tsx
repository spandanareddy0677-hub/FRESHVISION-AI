interface LoadingScreenProps {
  exiting?: boolean;
}

const PARTICLES: Array<{
  left: string;
  top: string;
  size: string;
  dur: string;
  delay: string;
}> = [
  { left: '12%', top: '76%', size: '4px', dur: '4.6s', delay: '0s' },
  { left: '22%', top: '62%', size: '3px', dur: '5.2s', delay: '0.4s' },
  { left: '31%', top: '82%', size: '5px', dur: '4.8s', delay: '0.9s' },
  { left: '42%', top: '70%', size: '3px', dur: '5.4s', delay: '0.2s' },
  { left: '54%', top: '78%', size: '4px', dur: '4.9s', delay: '0.6s' },
  { left: '66%', top: '66%', size: '5px', dur: '5.1s', delay: '0.1s' },
  { left: '75%', top: '80%', size: '3px', dur: '4.5s', delay: '0.7s' },
  { left: '84%', top: '60%', size: '4px', dur: '5.6s', delay: '0.3s' },
  { left: '18%', top: '34%', size: '3px', dur: '6.0s', delay: '0.5s' },
  { left: '80%', top: '30%', size: '3px', dur: '5.7s', delay: '0.8s' },
];

export function LoadingScreen({ exiting = false }: LoadingScreenProps) {
  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#04100A] via-[#092416] to-[#040E08] px-6 text-white transition-all duration-500 ease-out ${
        exiting ? 'pointer-events-none scale-[1.02] opacity-0' : 'opacity-100'
      }`}
      role="status"
      aria-live="polite"
      aria-label="FreshVision AI is loading"
    >
      {/* Natural ambient sunlight glow */}
      <div
        className="fv-light-beam pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[720px] rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(74, 222, 128, 0.22) 0%, rgba(22, 101, 52, 0.14) 40%, transparent 72%)',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 left-1/2 h-[320px] w-[620px] -translate-x-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(34, 197, 94, 0.14) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      {/* Subtle floating organic dust particles */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="fv-particle absolute rounded-full bg-emerald-300/70"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              boxShadow: '0 0 10px rgba(74, 222, 128, 0.65)',
              // Custom CSS vars for staggered motion
              ['--dur' as string]: p.dur,
              ['--delay' as string]: p.delay,
            }}
          />
        ))}
      </div>

      {/* Central logo & glowing botanical leaf */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="relative flex h-36 w-36 items-center justify-center sm:h-40 sm:w-40">
          {/* Ambient emerald halo behind logo */}
          <div
            className="fv-leaf-glow absolute inset-2 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(74, 222, 128, 0.42) 0%, rgba(22, 163, 74, 0.16) 52%, transparent 76%)',
            }}
            aria-hidden="true"
          />

          {/* Outer precision dashed arc */}
          <div
            className="fv-spin-reverse absolute inset-0 rounded-full border border-emerald-400/20"
            aria-hidden="true"
          />

          {/* Sweeping highlight arc */}
          <div
            className="fv-spin-fast absolute inset-2 rounded-full border border-transparent border-t-emerald-300/90 border-r-emerald-500/30"
            aria-hidden="true"
          />

          {/* Glass emblem housing the glowing green leaf */}
          <div className="fv-glass-dark fv-leaf-float relative flex h-24 w-24 items-center justify-center rounded-3xl shadow-2xl sm:h-28 sm:w-28">
            <svg
              viewBox="0 0 64 64"
              className="h-14 w-14 sm:h-16 sm:w-16"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  id="fvLeafGrad"
                  x1="14"
                  y1="50"
                  x2="50"
                  y2="12"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#166534" />
                  <stop offset="48%" stopColor="#22C55E" />
                  <stop offset="100%" stopColor="#BBF7D0" />
                </linearGradient>
                <filter
                  id="fvLeafBloom"
                  x="-30%"
                  y="-30%"
                  width="160%"
                  height="160%"
                >
                  <feGaussianBlur stdDeviation="2.6" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Optical viewfinder brackets */}
              <path
                d="M11 21V15a4 4 0 0 1 4-4h6M43 11h6a4 4 0 0 1 4 4v6M53 43v6a4 4 0 0 1-4 4h-6M21 53h-6a4 4 0 0 1-4-4v-6"
                stroke="rgba(167, 243, 208, 0.72)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />

              {/* Realistic glowing leaf blade */}
              <g filter="url(#fvLeafBloom)">
                <path
                  d="M46 17C29 17 18 26.5 17 45c18.5-1 29-11.5 29-28Z"
                  fill="url(#fvLeafGrad)"
                />
                {/* Primary stem & central vein */}
                <path
                  d="M16 47C23 39 32 30 44 19"
                  stroke="#ECFDF5"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
                {/* Fine lateral leaf veins */}
                <path
                  d="M27 36c-1.5-4.5-1-8.5 1-11M31 32c4.5 1 8.5.5 11-1.5M23 40c4 1 7.2.6 9.5-.8"
                  stroke="rgba(236, 253, 245, 0.7)"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />
              </g>
            </svg>
          </div>
        </div>

        {/* Elegant wide-tracked brand wordmark */}
        <h1 className="fv-rise mt-8 font-display text-3xl font-bold tracking-[0.2em] text-white sm:text-4xl">
          FRESHVISION AI
        </h1>

        {/* Requested tagline */}
        <p className="fv-rise-d1 mt-3 text-sm font-normal tracking-wide text-emerald-100/80 sm:text-base">
          See Freshness. Trust Intelligence.
        </p>

        {/* Smooth thin progress bar */}
        <div
          className="fv-rise-d2 mt-9 h-[3px] w-56 overflow-hidden rounded-full bg-white/12 sm:w-64"
          aria-hidden="true"
        >
          <div
            className="fv-progress-fill h-full w-full origin-left rounded-full"
            style={{
              background:
                'linear-gradient(90deg, #16A34A 0%, #4ADE80 65%, #D1FAE5 100%)',
              boxShadow: '0 0 12px rgba(74, 222, 128, 0.75)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
