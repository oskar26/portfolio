import { useEffect, useId, useRef } from "react";
import { reducedMotion, useSeen } from "../lib/motion";
import { cn } from "../utils/cn";

/* A pendulum that loses its swing: angle in degrees over `duration`, sampled finely enough to look continuous. */
function pendulum(amplitude: number, lag: number, duration: number): Keyframe[] {
  const period = 920;
  const decay = 850;
  return Array.from({ length: 91 }, (_, i) => {
    const t = (i / 90) * duration;
    const s = Math.max(0, t - lag);
    const end = 1 - (i / 90) ** 4; // settles exactly at rest
    return { transform: `rotate(${amplitude * Math.exp(-s / decay) * Math.sin((2 * Math.PI * s) / period) * end}deg)` };
  });
}

/** Bronze for third place. It drops in on its ribbon, swings out, and swings again when you nudge it. */
export function Medal({ className }: { className?: string }) {
  const id = useId();
  const [ref, seen] = useSeen<HTMLSpanElement>(0.8);
  const hang = useRef<SVGGElement>(null);
  const disc = useRef<SVGGElement>(null);
  const shine = useRef<SVGRectElement>(null);
  const busy = useRef(0);

  const play = (drop: boolean) => {
    if (reducedMotion() || performance.now() < busy.current) return;
    busy.current = performance.now() + 1800;
    const duration = 3200;
    if (drop) {
      hang.current?.parentElement?.animate(
        [
          { transform: "translateY(-34px)", opacity: 0, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
          { transform: "translateY(4px)", opacity: 1, offset: 0.62, easing: "ease-out" },
          { transform: "translateY(-2px)", offset: 0.82, easing: "ease-in-out" },
          { transform: "translateY(0)", opacity: 1 },
        ],
        { duration: 620, fill: "backwards" },
      );
    }
    const delay = drop ? 380 : 0;
    hang.current?.animate(pendulum(drop ? 15 : 11, 0, duration), { duration, delay });
    // the disc hangs from a ring, so it follows the ribbon a moment later
    disc.current?.animate(pendulum(drop ? 11 : 8, 150, duration), { duration, delay });
    shine.current?.animate([{ transform: "translateX(-10px)" }, { transform: "translateX(112px)" }], {
      duration: 900,
      delay: delay + 420,
      easing: "cubic-bezier(0.4, 0, 0.3, 1)",
    });
  };

  useEffect(() => {
    if (seen) play(true);
  }, [seen]);

  return (
    <span
      ref={ref}
      className={cn("medal inline-block shrink-0", className)}
      data-in={seen || undefined}
      onPointerEnter={() => play(false)}
      onPointerDown={() => play(false)}
    >
      <svg viewBox="0 0 72 98" className="h-full w-auto overflow-visible" role="img" aria-label="Bronze medal, third place">
        <defs>
          <linearGradient id={`${id}rim`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F3C6A0" />
            <stop offset="0.42" stopColor="#B97440" />
            <stop offset="0.62" stopColor="#8C4F24" />
            <stop offset="1" stopColor="#D49A6B" />
          </linearGradient>
          <linearGradient id={`${id}face`} x1="0.15" y1="0" x2="0.85" y2="1">
            <stop offset="0" stopColor="#DFA173" />
            <stop offset="0.55" stopColor="#B87242" />
            <stop offset="1" stopColor="#8F5228" />
          </linearGradient>
          <linearGradient id={`${id}glint`}>
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`${id}disc`}>
            <circle cx="36" cy="69" r="26" />
          </clipPath>
        </defs>
        <g className="medal-drop">
        <g ref={hang} className="medal-hang">
          {/* ribbon */}
          <path d="M52 2h15L43 42H29z" fill="#6E3712" />
          <path d="M20 2H5l24 40h14z" fill="#9A5A28" />
          <path d="M15 2h-5l24 40h5z" fill="#F4E2D2" />
          <path d="M30.5 40h11l1.5 5.5H29z" fill="#5A2D0E" />
          {/* ring between ribbon and disc, then the disc itself */}
          <g ref={disc} className="medal-disc">
          <circle cx="36" cy="45" r="4" fill="none" stroke="#8C4F24" strokeWidth="2.2" />
          <circle cx="36" cy="69" r="26" fill={`url(#${id}rim)`} />
          <circle cx="36" cy="69" r="24.4" fill="none" stroke="#6E3A17" strokeOpacity="0.45" strokeWidth="2.2" strokeDasharray="1.05 1.5" />
          <circle cx="36" cy="69" r="21.6" fill={`url(#${id}face)`} />
          <circle cx="36" cy="69" r="21.6" fill="none" stroke="#6E3A17" strokeOpacity="0.55" strokeWidth="1" />
          <circle cx="36" cy="69.8" r="20.6" fill="none" stroke="#FBE0C8" strokeOpacity="0.45" strokeWidth="0.8" />
          {/* engraved numeral */}
          <g fontFamily="Allo, system-ui, sans-serif" fontSize="31" fontWeight="750" textAnchor="middle">
            <text x="36.5" y="81.1" fill="#F6D2B2">
              3
            </text>
            <text x="36" y="80.2" fill="#54290C">
              3
            </text>
          </g>
          <g clipPath={`url(#${id}disc)`}>
            {/* parked left of the disc until it sweeps across */}
            <g transform="rotate(18 36 69)">
              <rect ref={shine} x="-34" y="30" width="26" height="78" fill={`url(#${id}glint)`} />
            </g>
          </g>
          </g>
        </g>
        </g>
      </svg>
    </span>
  );
}
