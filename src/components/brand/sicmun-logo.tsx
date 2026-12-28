import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

const LOGO_SRC = "/sicmun-logo.png";

const sizeMap = {
  sm: { px: 40, className: "h-10 w-10" },
  md: { px: 48, className: "h-12 w-12" },
  lg: { px: 72, className: "h-[4.5rem] w-[4.5rem]" },
  xl: { px: 112, className: "h-28 w-28" },
} as const;

type SicmunLogoProps = {
  size?: keyof typeof sizeMap;
  showWordmark?: boolean;
  href?: string;
  className?: string;
  priority?: boolean;
};

export function SicmunLogo({
  size = "md",
  showWordmark = false,
  href,
  className,
  priority = false,
}: SicmunLogoProps) {
  const dimensions = sizeMap[size];

  const content = (
    <>
      <span
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center",
          dimensions.className,
        )}
      >
        <Image
          src={LOGO_SRC}
          alt="SICMUN IX"
          width={dimensions.px}
          height={dimensions.px}
          className="h-full w-full object-contain drop-shadow-sm dark:drop-shadow-[0_2px_10px_rgba(255,255,255,0.08)]"
          priority={priority}
        />
      </span>
      {showWordmark ? (
        <span className="font-display text-lg tracking-tight text-foreground">
          SICMUN
        </span>
      ) : null}
    </>
  );

  const wrapperClass = cn("flex items-center gap-2.5", className);

  if (href) {
    return (
      <Link href={href} className={wrapperClass}>
        {content}
      </Link>
    );
  }

  return <div className={wrapperClass}>{content}</div>;
}
