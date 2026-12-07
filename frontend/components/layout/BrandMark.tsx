import Link from "next/link";
import { cn } from "@/frontend/lib/utils";

interface BrandMarkProps {
  href?: string;
  className?: string;
  /** Wrap the logo in a crisp white surface for use on dark obsidian backgrounds. */
  inverted?: boolean;
  /** "default" fits the 64px top navbar; "lg" fits auth and landing headers. */
  size?: "default" | "lg";
}

export function BrandMark({
  href = "/",
  className,
  inverted,
  size = "default",
}: BrandMarkProps) {
  return (
    <Link
      href={href}
      aria-label="JomParttime"
      className={cn(
        "inline-flex min-h-[44px] shrink-0 items-center",
        inverted && "rounded-xl bg-white px-2.5 py-1",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static vector brand logo in public/ */}
      <img
        src="/jomparttime-logo.svg"
        alt="JomParttime"
        width={460}
        height={272}
        className={cn(
          "w-auto object-contain",
          size === "lg" ? "h-14" : "h-10 sm:h-11"
        )}
      />
    </Link>
  );
}
