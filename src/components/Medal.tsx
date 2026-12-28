import { useEffect, useId, useState } from "react";
import { useSeen } from "../lib/motion";
import { cn } from "../utils/cn";

/** Bronze for third place. It swings when it comes into view, and again when you nudge it. */
export function Medal({ className }: { className?: string }) {
  const id = useId();
  const [ref, seen] = useSeen<HTMLSpanElement>(0.8);
  const [swing, setSwing] = useState(false);
  useEffect(() => setSwing(seen), [seen]);

  return (
    <span
      ref={ref}
      className={cn("medal inline-block shrink-0", className)}
      data-swing={swing || undefined}
      onPointerEnter={() => setSwing(true)}
      onPointerDown={() => setSwing(true)}
      onAnimationEnd={(e) => e.animationName === "swing" && setSwing(false)}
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
        <g className="medal-body">
          {/* ribbon */}
          <path d="M52 2h15L43 42H29z" fill="#6E3712" />
          <path d="M20 2H5l24 40h14z" fill="#9A5A28" />
          <path d="M15 2h-5l24 40h5z" fill="#F4E2D2" />
          <path d="M30.5 40h11l1.5 5.5H29z" fill="#5A2D0E" />
          {/* disc */}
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
            <rect className="medal-shine" x="-34" y="34" width="26" height="72" fill={`url(#${id}glint)`} transform="rotate(18 -21 69)" />
          </g>
        </g>
      </svg>
    </span>
  );
}
