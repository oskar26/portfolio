import type { ImgHTMLAttributes } from "react";
import { useLoaded } from "../lib/motion";
import { cn } from "../utils/cn";

/** Never cropped: width 100%, height auto, so the picture keeps its aspect ratio. Fades in once loaded. */
export function Img({ className, loading = "lazy", ...rest }: ImgHTMLAttributes<HTMLImageElement>) {
  const { loaded, ref, onLoad } = useLoaded();
  return <img ref={ref} onLoad={onLoad} loading={loading} decoding="async" className={cn("fade block h-auto w-full", loaded ? "opacity-100" : "opacity-0", className)} {...rest} />;
}
