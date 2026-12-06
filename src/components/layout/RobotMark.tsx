"use client";

import { useId, useRef } from "react";
import { cn } from "@/lib/utils";

/*
 * Animated robot mascot (vector redraw of the brand robot).
 * Idle: gentle float + blink (CSS; off for reduced motion).
 * Tap / click / Enter: raises the right arm and waves.
 * The arm is rotated with SVG transform attributes (explicit pivot points),
 * which behaves the same in every browser.
 */

const SHOULDER = [71, 74] as const;
const ELBOW = [71, 87] as const;
const DURATION = 1900;
// [time 0..1, angle in degrees]; negative = raise outward/up
const SHOULDER_KEYS: [number, number][] = [[0, 0], [0.18, -80], [0.84, -80], [1, 0]];
const ELBOW_KEYS: [number, number][] = [[0, 0], [0.18, -75], [0.3, -50], [0.42, -100], [0.54, -50], [0.66, -100], [0.84, -75], [1, 0]];

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
function at(keys: [number, number][], t: number) {
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    const [t0, v0] = keys[i - 1];
    if (t <= t1) return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0 || 1));
  }
  return keys[keys.length - 1][1];
}

export function RobotMark({ className, interactive = true }: { className?: string; interactive?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const arm_ = useRef<SVGGElement>(null);
  const forearm = useRef<SVGGElement>(null);
  const running = useRef(false);

  function wave() {
    if (running.current || !arm_.current || !forearm.current) return;
    running.current = true;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION);
      arm_.current?.setAttribute("transform", `rotate(${at(SHOULDER_KEYS, t).toFixed(2)} ${SHOULDER[0]} ${SHOULDER[1]})`);
      forearm.current?.setAttribute("transform", `rotate(${at(ELBOW_KEYS, t).toFixed(2)} ${ELBOW[0]} ${ELBOW[1]})`);
      if (t < 1) requestAnimationFrame(step);
      else running.current = false;
    };
    requestAnimationFrame(step);
  }

  const g = (n: string) => `${n}-${uid}`;
  const svg = (
    <svg viewBox="6 4 90 132" aria-hidden="true" className={cn("robot block h-full w-auto overflow-visible", className)}>
      <defs>
        <radialGradient id={g("gloss")} cx="0.35" cy="0.28" r="0.9">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#eceef3" />
          <stop offset="1" stopColor="#c2c7d1" />
        </radialGradient>
        <linearGradient id={g("metal")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d3d8e0" />
          <stop offset="1" stopColor="#6f7682" />
        </linearGradient>
        <linearGradient id={g("visor")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b2f36" />
          <stop offset="1" stopColor="#0d0f12" />
        </linearGradient>
        <filter id={g("glow")} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1.1" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={g("soft")} x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </defs>

      {/* floor shadow (does not float) */}
      <ellipse cx="50" cy="133" rx="24" ry="2.4" fill="#5b6270" opacity="0.35" filter={`url(#${g("soft")})`} />

      <g className="robot-float">
        {/* legs + boots */}
        {[0, 1].map((i) => {
          const x = i ? 59 : 41;
          return (
            <g key={i}>
              <rect x={x - 4.5} y="100" width="9" height="7" rx="2" fill={`url(#${g("metal")})`} />
              <rect x={x - 3.5} y="107" width="7" height="8" rx="1.5" fill="#23262c" />
              <path
                d={`M${x - 6} 114H${x + 6}Q${x + 8} 114 ${x + 8} 118V125Q${x + 8} 128 ${x + 5} 128H${x - 6}Q${x - 9} 128 ${x - 8.5} 125Q${x - 8} 118 ${x - 6} 114Z`}
                fill={`url(#${g("gloss")})`}
                stroke="#9aa2b1" strokeWidth="0.7"
              />
              <rect x={x - 9} y="127" width="18" height="3.6" rx="1.6" fill="#6b717d" />
            </g>
          );
        })}

        {/* neck */}
        <rect x="44" y="61" width="12" height="9" rx="2" fill="#23262c" />
        <path d="M44.5 63.5H55.5M44.5 66H55.5M44.5 68.5H55.5" stroke="#4a4f58" strokeWidth="0.8" />

        {/* waist + hips */}
        <rect x="41" y="86" width="18" height="11" rx="3" fill="#1f2226" />
        <path d="M41.5 88.5H58.5M41.5 91H58.5M41.5 93.5H58.5" stroke="#454a53" strokeWidth="0.9" />
        <path d="M40 96H60Q63 96 62.3 99.5Q60.5 105 50 105Q39.5 105 37.7 99.5Q37 96 40 96Z" fill={`url(#${g("gloss")})`} stroke="#9aa2b1" strokeWidth="0.7" />

        {/* torso */}
        <path d="M36 68H64Q68.5 68 68.5 72.5V80Q68.5 87.5 60 88H40Q31.5 87.5 31.5 80V72.5Q31.5 68 36 68Z" fill={`url(#${g("gloss")})`} stroke="#9aa2b1" strokeWidth="0.7" />
        <circle cx="60" cy="74" r="2.2" fill="#e9fdfd" stroke="#4fd8d6" strokeWidth="1" />

        {/* arms: left rests, right waves */}
        {[0, 1].map((i) => {
          const x = i ? 71 : 29;
          const arm = (
            <>
              <rect x={x - 2.4} y="74" width="4.8" height="11" rx="2.4" fill={`url(#${g("metal")})`} />
              <g ref={i ? forearm : undefined}>
                <circle cx={x} cy="87" r="2.8" fill="#23262c" />
                <rect x={x - 4.6} y="88.5" width="9.2" height="15" rx="4" fill={`url(#${g("gloss")})`} stroke="#9aa2b1" strokeWidth="0.7" />
                <rect x={x - 3} y="103" width="6" height="3" rx="1" fill="#23262c" />
                <g fill="none" stroke="#8d94a2" strokeWidth="1.7" strokeLinecap="round">
                  <path d={`M${x - 3} 106.5V110Q${x - 3} 112 ${x - 1.6} 112.6`} />
                  <path d={`M${x} 106.5V112`} />
                  <path d={`M${x + 3} 106.5V110Q${x + 3} 112 ${x + 1.6} 112.6`} />
                </g>
              </g>
              <circle cx={x} cy="73" r="3.6" fill={`url(#${g("metal")})`} />
              <circle cx={x} cy="73" r="2" fill="none" stroke="#4fd8d6" strokeWidth="0.9" />
            </>
          );
          return i ? (
            <g key={i} ref={arm_}>
              {arm}
            </g>
          ) : (
            <g key={i}>{arm}</g>
          );
        })}

        {/* antennas */}
        <path d="M22 31V16M78 31V16" stroke="#7b8290" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="22" cy="14.5" r="2.4" fill="#7ff5f2" filter={`url(#${g("glow")})`} />
        <circle cx="78" cy="14.5" r="2.4" fill="#7ff5f2" filter={`url(#${g("glow")})`} />

        {/* ear pieces */}
        {[18.5, 81.5].map((cx) => (
          <g key={cx}>
            <ellipse cx={cx} cy="41" rx="4.6" ry="9.5" fill={`url(#${g("metal")})`} />
            <ellipse cx={cx} cy="41" rx="2.2" ry="6.5" fill="none" stroke="#5ff3f0" strokeWidth="1" />
          </g>
        ))}

        {/* head */}
        <path d="M50 15C70 15 81 26 81 40C81 55 72 63 50 63C28 63 19 55 19 40C19 26 30 15 50 15Z" fill={`url(#${g("gloss")})`} stroke="#9aa2b1" strokeWidth="0.7" />
        <path d="M38 16.5C36.4 21 36.3 25 37 28.5M62 16.5C63.6 21 63.7 25 63 28.5M37 28.5Q50 27.3 63 28.5" fill="none" stroke="#c6cbd5" strokeWidth="0.6" />
        <ellipse cx="34" cy="21" rx="6" ry="2" fill="#ffffff" opacity="0.8" transform="rotate(-20 34 21)" />

        {/* visor + face */}
        <rect x="25.5" y="30" width="49" height="27" rx="11" fill={`url(#${g("visor")})`} stroke="#8d94a3" strokeWidth="1" />
        <path d="M30 33.5Q42 31.5 58 32" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        <g className="robot-eyes" fill="#7ff5f2" filter={`url(#${g("glow")})`}>
          <ellipse cx="39.5" cy="42.5" rx="4.4" ry="5.8" />
          <ellipse cx="60.5" cy="42.5" rx="4.4" ry="5.8" />
        </g>
        <path d="M46.5 50Q50 52.6 53.5 50" fill="none" stroke="#7ff5f2" strokeWidth="1.3" strokeLinecap="round" filter={`url(#${g("glow")})`} />
      </g>
    </svg>
  );

  if (!interactive) return svg;
  return (
    <button
      type="button"
      onClick={wave}
      aria-label="Say hi to our robot"
      title="Say hi!"
      className="h-full shrink-0 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      {svg}
    </button>
  );
}
