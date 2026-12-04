import Link from "next/link";
import { cn } from "@/frontend/lib/utils";

interface BrandMarkProps {
  href?: string;
  className?: string;
  /** Render white text for use on obsidian surfaces. */
  inverted?: boolean;
}

export function BrandMark({ href = "/", className, inverted }: BrandMarkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold",
        inverted ? "text-white" : "text-[#09090b]",
        className
      )}
    >
      <span
        aria-hidden
        className="grid h-7 w-7 place-items-center rounded-lg bg-[#1d4ed8] font-heading text-[13px] font-bold text-white"
      >
        J
      </span>
      <span className="font-heading text-lg font-bold tracking-tight">
        JomParttime
      </span>
    </Link>
  );
}
