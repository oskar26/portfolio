import { cn } from "../utils/cn";
import { FLIP, HALF, LETTERS } from "./logoPaths";

/** The wordmark. `currentColor` is the text colour, the upper half of the O is always blue. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 60 811 290" height="28" role="img" aria-label="Oskar" className={className}>
      <g transform="translate(124.1,210.9) scale(0.14461) translate(-966,-966)">
        <g transform="translate(0,-30)">
          <path d={HALF} fill="#4462FF" />
        </g>
        <g transform="translate(0,30)">
          <path transform={FLIP} d={HALF} fill="currentColor" />
        </g>
      </g>
      {LETTERS.map((l) => (
        <path key={l.x} transform={`translate(${l.x},320) scale(0.14648,-0.14648)`} d={l.d} fill="currentColor" />
      ))}
    </svg>
  );
}

/** The O alone. `gap` is how far each half moves away from the middle. */
export function Mark({ className, top = "#4462FF", bottom = "currentColor", gap = 32, children }: { className?: string; top?: string; bottom?: string; gap?: number; children?: React.ReactNode }) {
  return (
    <svg viewBox="216 116 1500 1700" className={className} aria-hidden="true">
      <g className="half-top">
        <path d={HALF} fill={top} transform={`translate(0 ${-gap})`} />
      </g>
      <g className="half-bottom">
        <path d={HALF} fill={bottom} transform={`translate(0 ${gap}) ${FLIP}`} />
      </g>
      {children}
    </svg>
  );
}

/** The upper half alone: the marker above section titles. Takes the text colour. */
export function Half({ className }: { className?: string }) {
  return (
    <svg viewBox="245 217 1442 725" className={cn("mb-3 block h-3.5 w-7 md:h-4 md:w-8", className)} aria-hidden="true">
      <path d={HALF} fill="currentColor" />
    </svg>
  );
}

/** Third place: the O with a 3 inside. Flat, no medal. */
export function Award({ className }: { className?: string }) {
  return (
    <span className={cn("inline-block shrink-0", className)}>
      <svg viewBox="216 116 1500 1700" className="h-full w-auto" role="img" aria-label="Third place">
        <path d={HALF} fill="#4462FF" transform="translate(0 -32)" />
        <path d={HALF} fill="#121318" transform={`translate(0 32) ${FLIP}`} />
        <text x="966" y="1190" textAnchor="middle" fontFamily="Allo, system-ui, sans-serif" fontSize="640" fontWeight="750" fill="#121318">
          3
        </text>
      </svg>
    </span>
  );
}

/** Half rings, up and down in turn: the one pattern of this site. */
export function Wave({ className }: { className?: string }) {
  return (
    <svg className={className} width="100%" height="28" aria-hidden="true">
      <defs>
        <pattern id="wave" width="88" height="28" patternUnits="userSpaceOnUse">
          <path d={HALF} fill="#4462FF" transform="translate(22 9) scale(0.025) translate(-966 -579)" />
          <path d={HALF} fill="#B5C0FF" transform={`translate(66 19) scale(0.025) translate(-966 -1353) ${FLIP}`} />
        </pattern>
      </defs>
      <rect width="100%" height="28" fill="url(#wave)" />
    </svg>
  );
}
