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

const SHOULDER = [71, 71] as const;
const ELBOW = [74, 80] as const;
const DURATION = 1900;
// [time 0..1, angle in degrees]; negative = raise outward/up
const SHOULDER_KEYS: [number, number][] = [[0, 0], [0.18, -78], [0.84, -78], [1, 0]];
const ELBOW_KEYS: [number, number][] = [[0, 0], [0.18, -80], [0.3, -50], [0.42, -100], [0.54, -50], [0.66, -100], [0.84, -80], [1, 0]];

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
  const arm = useRef<SVGGElement>(null);
  const forearm = useRef<SVGGElement>(null);
  const running = useRef(false);

  function wave() {
    if (running.current || !arm.current || !forearm.current) return;
    running.current = true;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION);
      arm.current?.setAttribute("transform", `rotate(${at(SHOULDER_KEYS, t).toFixed(2)} ${SHOULDER[0]} ${SHOULDER[1]})`);
      forearm.current?.setAttribute("transform", `rotate(${at(ELBOW_KEYS, t).toFixed(2)} ${ELBOW[0]} ${ELBOW[1]})`);
      if (t < 1) requestAnimationFrame(step);
      else running.current = false;
    };
    requestAnimationFrame(step);
  }

  const g = (n: string) => `${n}-${uid}`;
  const svg = (
    <svg viewBox="8 1 88 114" aria-hidden="true" className={cn("robot block h-full w-auto overflow-visible", className)}>
      <defs>
        <linearGradient id={g("shell")} x1="20" y1="10" x2="85" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f6f3ff" />
          <stop offset="0.45" stopColor="#cbbcfb" />
          <stop offset="1" stopColor="#97a6f4" />
        </linearGradient>
        <radialGradient id={g("round")} cx="0.36" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#fbfaff" />
          <stop offset="0.5" stopColor="#d2c4fc" />
          <stop offset="1" stopColor="#8f9df0" />
        </radialGradient>
        <radialGradient id={g("ball")} cx="0.35" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#c4b5fd" />
          <stop offset="1" stopColor="#7c3aed" />
        </radialGradient>
        <filter id={g("glow")} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={g("soft")} x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </defs>

      {/* floor glow (does not float) */}
      <ellipse cx="50" cy="111" rx="20" ry="2.6" fill="#5ff3f0" opacity="0.35" filter={`url(#${g("soft")})`} />

      <g className="robot-float">
        {/* legs */}
        <rect x="38" y="93" width="9" height="15" rx="4.5" fill={`url(#${g("shell")})`} stroke="#2b2163" strokeOpacity="0.45" strokeWidth="0.9" />
        <rect x="53" y="93" width="9" height="15" rx="4.5" fill={`url(#${g("shell")})`} stroke="#2b2163" strokeOpacity="0.45" strokeWidth="0.9" />
        <ellipse cx="42.5" cy="108" rx="6" ry="2.6" fill="#b9b0f6" />
        <ellipse cx="57.5" cy="108" rx="6" ry="2.6" fill="#b9b0f6" />

        {/* left arm (resting) */}
        <g fill="none" stroke={`url(#${g("shell")})`} strokeLinecap="round">
          <path d="M29 71 L26 80 L24 88" strokeWidth="8" strokeLinejoin="round" />
          <path d="M19 93.5 A5 5 0 0 1 29 93.5" strokeWidth="4.2" />
        </g>

        {/* right arm (waves) */}
        <g ref={arm} fill="none" stroke={`url(#${g("shell")})`} strokeLinecap="round">
          <path d="M71 71 L74 80" strokeWidth="8" />
          <g ref={forearm}>
            <path d="M74 80 L76 88" strokeWidth="8" />
            <path d="M71 93.5 A5 5 0 0 1 81 93.5" strokeWidth="4.2" />
          </g>
        </g>

        {/* body */}
        <path d="M50 59C66 59 73 67 73 79C73 93 63 100 50 100C37 100 27 93 27 79C27 67 34 59 50 59Z" fill={`url(#${g("round")})`} stroke="#2b2163" strokeOpacity="0.45" strokeWidth="0.9" />
        <path d="M31 85Q50 91 69 85" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" />
        <path d="M41 66H59V73A9 9 0 0 1 41 73Z" fill="#0b1030" />
        <g fill="none" stroke="#5ff3f0" strokeWidth="1.3" strokeLinecap="round" filter={`url(#${g("glow")})`}>
          <path d="M45.2 72.4Q50 67.8 54.8 72.4" />
          <path d="M47.4 74.6Q50 72.3 52.6 74.6" />
          <circle cx="50" cy="77.2" r="0.9" fill="#5ff3f0" />
        </g>

        {/* antenna */}
        <path d="M50 18V10" stroke="#cbbcfb" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="50" cy="7" r="4.2" fill={`url(#${g("ball")})`} />

        {/* ears + head */}
        <ellipse cx="18.5" cy="39" rx="4.8" ry="8.5" fill="#a99af5" stroke="#2b2163" strokeOpacity="0.45" strokeWidth="0.9" />
        <ellipse cx="81.5" cy="39" rx="4.8" ry="8.5" fill="#a99af5" stroke="#2b2163" strokeOpacity="0.45" strokeWidth="0.9" />
        {/* shadow under the head */}
        <ellipse cx="50" cy="61.5" rx="21" ry="3.2" fill="#1b1550" opacity="0.35" />
        <rect x="19" y="16" width="62" height="45" rx="21" fill={`url(#${g("round")})`} stroke="#2b2163" strokeOpacity="0.45" strokeWidth="0.9" />
        <ellipse cx="33" cy="22.5" rx="8" ry="2.6" fill="#ffffff" opacity="0.6" transform="rotate(-14 33 22.5)" />

        {/* face screen */}
        <rect x="26" y="24.5" width="48" height="29" rx="13" fill="#0b1030" />
        <rect x="26" y="24.5" width="48" height="29" rx="13" fill="none" stroke="#2a3370" strokeWidth="0.8" />
        <g className="robot-eyes" fill="none" stroke="#5ff3f0" strokeWidth="3.2" strokeLinecap="round" filter={`url(#${g("glow")})`}>
          <path d="M35 42Q40 34.5 45 42" />
          <path d="M55 42Q60 34.5 65 42" />
        </g>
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
