import Link from "next/link";
import { cn } from "@/frontend/lib/utils";

interface BrandMarkProps {
  href?: string;
  className?: string;
  /** "default" fits the 64px top navbar; "lg" fits auth and landing headers. */
  size?: "default" | "lg";
  /** Icon-only between `md` and `xl`, where the in-app navbar links need the room. */
  compact?: boolean;
}

/**
 * JomParttime brand lockup: cobalt "J-check" tile (a shift that curls into a
 * verified tick, with an amber clock-in dot) plus a live-text wordmark.
 */
export function BrandMark({ href = "/", className, size = "default", compact }: BrandMarkProps) {
  const lg = size === "lg";
  return (
    <Link
      href={href}
      aria-label="JomParttime home"
      className={cn("inline-flex min-h-[44px] shrink-0 items-center gap-2.5", className)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static vector brand mark in public/ */}
      <img src="/jomparttime-mark.svg" alt="" width={64} height={64} className={lg ? "h-11 w-11" : "h-9 w-9"} />
      <span
        className={cn(
          "font-heading font-bold tracking-[-0.03em] text-[#09090b]",
          lg ? "text-[26px]" : "text-[20px]",
          compact && "md:hidden xl:inline"
        )}
      >
        Jom<span className="text-[#1d4ed8]">Parttime</span>
      </span>
    </Link>
  );
}
