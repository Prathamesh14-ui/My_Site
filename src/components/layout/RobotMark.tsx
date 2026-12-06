"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/*
 * Animated robot mascot (vector redraw of the brand robot).
 * Idle: gentle float + blink (CSS; off for reduced motion).
 * Tap: opens a small menu — Say hi (waves its right hand), Namaste, Dance —
 * and shows a speech bubble. Joints are rotated with SVG transform attributes
 * around explicit pivot points, which behaves the same in every browser.
 *
 * Left/right below are the robot's own: its right arm is on the viewer's left.
 */

type Keys = [number, number][]; // [time 0..1, value]
type Joint = "rS" | "rE" | "lS" | "lE" | "body" | "head";
type Action = { id: string; label: string; emoji: string; say: string; duration: number; keys: Partial<Record<Joint, Keys>> };

// Pivot points in SVG units. Positive rotation = clockwise on screen.
const PIVOT: Record<Joint, readonly [number, number]> = {
  rS: [30, 73], // robot's right shoulder (viewer's left)
  rE: [30, 87],
  lS: [70, 73],
  lE: [70, 87],
  body: [50, 119], // dance sways around the feet
  head: [50, 64],
};

const ACTIONS: Action[] = [
  {
    id: "hi",
    label: "Say hi",
    emoji: "👋",
    say: "Hi there! 👋",
    duration: 2000,
    keys: {
      rS: [[0, 0], [0.18, 75], [0.84, 75], [1, 0]],
      rE: [[0, 0], [0.18, 105], [0.3, 80], [0.42, 125], [0.54, 80], [0.66, 125], [0.84, 105], [1, 0]],
    },
  },
  {
    id: "namaste",
    label: "Namaste",
    emoji: "🙏",
    say: "Namaste 🙏",
    duration: 2300,
    keys: {
      rS: [[0, 0], [0.25, -6], [0.78, -6], [1, 0]],
      rE: [[0, 0], [0.25, -130], [0.78, -130], [1, 0]],
      lS: [[0, 0], [0.25, 6], [0.78, 6], [1, 0]],
      lE: [[0, 0], [0.25, 130], [0.78, 130], [1, 0]],
      head: [[0, 0], [0.3, 0], [0.45, 2], [0.65, 2], [0.8, 0], [1, 0]],
    },
  },
  {
    id: "dance",
    label: "Dance",
    emoji: "💃",
    say: "Let's dance! 🎶",
    duration: 2400,
    keys: {
      body: [[0, 0], [0.12, 6], [0.28, -6], [0.44, 6], [0.6, -6], [0.76, 6], [0.9, -3], [1, 0]],
      rS: [[0, 0], [0.12, 35], [0.28, -10], [0.44, 35], [0.6, -10], [0.76, 35], [1, 0]],
      rE: [[0, 0], [0.12, 40], [0.44, 40], [0.76, 40], [1, 0]],
      lS: [[0, 0], [0.12, 10], [0.28, -35], [0.44, 10], [0.6, -35], [0.76, 10], [1, 0]],
      lE: [[0, 0], [0.28, -40], [0.6, -40], [1, 0]],
    },
  },
];

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
function at(keys: Keys, t: number) {
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    const [t0, v0] = keys[i - 1];
    if (t <= t1) return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0 || 1));
  }
  return keys[keys.length - 1][1];
}

export function RobotMark({ className, interactive = true }: { className?: string; interactive?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const menuId = `robot-menu-${uid}`;
  const svgRef = useRef<SVGSVGElement>(null);
  const running = useRef(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Close the menu on outside tap or Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => () => clearTimeout(bubbleTimer.current), []);

  function play(action: Action) {
    setOpen(false);
    clearTimeout(bubbleTimer.current);
    setBubble(action.say);
    bubbleTimer.current = setTimeout(() => setBubble(null), action.duration + 400);
    if (running.current) return;
    running.current = true;
    let start = -1;
    const step = (now: number) => {
      if (start < 0) start = now;
      const t = Math.min(1, (now - start) / action.duration);
      (Object.keys(PIVOT) as Joint[]).forEach((j) => {
        const el = svgRef.current?.querySelector<SVGGElement>(`[data-joint="${j}"]`);
        if (!el) return;
        const v = action.keys[j] ? at(action.keys[j]!, t) : 0;
        const [cx, cy] = PIVOT[j];
        el.setAttribute("transform", j === "head" ? `translate(0 ${v.toFixed(2)})` : `rotate(${v.toFixed(2)} ${cx} ${cy})`);
      });
      if (t < 1) requestAnimationFrame(step);
      else running.current = false;
    };
    requestAnimationFrame(step);
  }

  const g = (n: string) => `${n}-${uid}`;

  const arm = (side: "r" | "l") => {
    const x = side === "r" ? 30 : 70;
    return (
      <g data-joint={`${side}S`}>
        {/* upper arm */}
        <rect x={x - 4.5} y="73" width="9" height="13" rx="3.5" fill={`url(#${g("purple")})`} stroke="#3b1d86" strokeWidth="0.6" />
        <g data-joint={`${side}E`}>
          <circle cx={x} cy="87.5" r="2.6" fill="#1b1730" />
          {/* forearm cuff */}
          <rect x={x - 5} y="88.5" width="10" height="10" rx="3" fill={`url(#${g("purple")})`} stroke="#3b1d86" strokeWidth="0.6" />
          {/* mechanical hand */}
          <rect x={x - 3.5} y="98" width="7" height="3.6" rx="1.4" fill="#15131f" />
          <g fill="none" stroke="#2d2a42" strokeWidth="1.6" strokeLinecap="round">
            <path d={`M${x - 3} 101.5V104.5Q${x - 3} 106.3 ${x - 1.7} 106.8`} />
            <path d={`M${x} 101.5V106.5`} />
            <path d={`M${x + 3} 101.5V104.5Q${x + 3} 106.3 ${x + 1.7} 106.8`} />
          </g>
        </g>
        {/* shoulder joint */}
        <circle cx={x} cy="73" r="3.4" fill="#1b1730" />
        <circle cx={x} cy="73" r="1.6" fill="#e040fb" opacity="0.85" />
      </g>
    );
  };

  const leg = (x: number) => (
    <g key={x}>
      <rect x={x - 4.5} y="95" width="9" height="6" rx="1.5" fill="#24203a" />
      <rect x={x - 6.5} y="99.5" width="13" height="9" rx="3" fill={`url(#${g("purple")})`} stroke="#3b1d86" strokeWidth="0.6" />
      <rect x={x - 9.5} y="107" width="19" height="10" rx="4" fill={`url(#${g("purple")})`} stroke="#3b1d86" strokeWidth="0.6" />
      <rect x={x - 5} y="109.4" width="8" height="1.7" rx="0.85" fill="#e040fb" />
      <rect x={x - 9.5} y="116" width="19" height="3.6" rx="1.6" fill="#24203a" />
    </g>
  );

  const svg = (
    <svg ref={svgRef} viewBox="4 4 92 118" aria-hidden="true" className={cn("robot block h-full w-auto overflow-visible", className)}>
      <defs>
        <radialGradient id={g("purple")} cx="0.35" cy="0.25" r="0.95">
          <stop offset="0" stopColor="#c19bff" />
          <stop offset="0.45" stopColor="#8b46ff" />
          <stop offset="1" stopColor="#5321c4" />
        </radialGradient>
        <linearGradient id={g("visor")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b1d2e" />
          <stop offset="1" stopColor="#05060c" />
        </linearGradient>
        <filter id={g("glow")} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1.4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={g("soft")} x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </defs>

      {/* floor glow (does not move) */}
      <ellipse cx="50" cy="120.5" rx="24" ry="2.4" fill="#4fc3ff" opacity="0.3" filter={`url(#${g("soft")})`} />

      <g data-joint={"body"}>
        <g className="robot-float">
          {leg(41)}
          {leg(59)}

          {/* hips + torso */}
          <rect x="38" y="88" width="24" height="9" rx="3" fill="#1d1a2c" />
          <path d="M37 67H63Q68 67 68 72V82Q68 90 60 91H40Q32 90 32 82V72Q32 67 37 67Z" fill={`url(#${g("purple")})`} stroke="#3b1d86" strokeWidth="0.6" />
          <path d="M33 81.5H67" stroke="#3b1d86" strokeWidth="0.6" />
          <rect x="43" y="71.5" width="14" height="7" rx="2" fill="#6a33dc" stroke="#2b1566" strokeWidth="0.8" />
          <circle cx="54.6" cy="76.4" r="0.7" fill="#4fc3ff" />

          {arm("r")}
          {arm("l")}

          <g data-joint={"head"}>
            {/* neck glow */}
            <ellipse cx="50" cy="65.5" rx="6.5" ry="3" fill="#1a1530" />
            <ellipse cx="50" cy="65" rx="3.5" ry="1.3" fill="#4fc3ff" opacity="0.55" filter={`url(#${g("glow")})`} />

            {/* ear pieces */}
            <rect x="9.5" y="29" width="7.5" height="21" rx="3.6" fill="#24203a" />
            <rect x="11" y="31" width="3" height="17" rx="1.5" fill="#e040fb" />
            <rect x="83" y="29" width="7.5" height="21" rx="3.6" fill="#24203a" />
            <rect x="86" y="31" width="3" height="17" rx="1.5" fill="#e040fb" />

            {/* helmet */}
            <path d="M50 6C73 6 86 20 86 37C86 55 74 64 50 64C26 64 14 55 14 37C14 20 27 6 50 6Z" fill={`url(#${g("purple")})`} stroke="#3b1d86" strokeWidth="0.7" />
            <ellipse cx="33" cy="14.5" rx="9" ry="2.6" fill="#ffffff" opacity="0.35" transform="rotate(-18 33 14.5)" />
            <rect x="43" y="10.5" width="14" height="3" rx="1.5" fill="#e040fb" filter={`url(#${g("glow")})`} />

            {/* visor */}
            <rect x="21" y="23" width="58" height="33" rx="14" fill={`url(#${g("visor")})`} stroke="#2b1566" strokeWidth="1.4" />
            <path d="M27 27.5Q42 25 64 26" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="1.3" fill="none" strokeLinecap="round" />
            <path d="M28 30L32 35M72 30L68 35" stroke="#7b4ae0" strokeWidth="0.6" />
            <g className="robot-eyes" filter={`url(#${g("glow")})`}>
              <circle cx="37" cy="41" r="6" fill="#3fb8ff" />
              <circle cx="63" cy="41" r="6" fill="#3fb8ff" />
              <circle cx="37" cy="41" r="3.6" fill="#a8e6ff" />
              <circle cx="63" cy="41" r="3.6" fill="#a8e6ff" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );

  if (!interactive) return svg;
  return (
    <span ref={wrap} className="relative block h-full">
      <button
        ref={toggle}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Robot: choose a greeting"
        aria-expanded={open}
        aria-controls={menuId}
        title="Tap me!"
        className="h-full shrink-0 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {svg}
      </button>

      {open && (
        <div
          id={menuId}
          aria-label="Robot greetings"
          className="absolute left-0 top-full z-50 mt-2 flex min-w-40 flex-col gap-0.5 rounded-xl border border-line bg-surface p-1.5 text-sm font-medium shadow-[0_12px_32px_-12px_var(--shadow-strong)]"
        >
          {ACTIONS.map((a, i) => (
            <button
              key={a.id}
              type="button"
              autoFocus={i === 0}
              onClick={() => play(a)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-fg hover:bg-ink/[0.06] focus-visible:bg-ink/[0.06] focus-visible:outline-none"
            >
              <span aria-hidden="true">{a.emoji}</span>
              {a.label}
            </button>
          ))}
        </div>
      )}

      <span
        role="status"
        className={cn(
          "pointer-events-none absolute left-1 top-full z-40 mt-2 whitespace-nowrap rounded-xl rounded-tl-sm bg-fg px-3 py-1.5 text-sm font-medium text-bg shadow-lg transition-all duration-300",
          bubble && !open ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0",
        )}
      >
        {bubble}
      </span>
    </span>
  );
}
