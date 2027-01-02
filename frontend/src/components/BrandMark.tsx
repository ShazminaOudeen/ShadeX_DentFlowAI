export function ToothMark({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 5.5c-1.5-1.5-4.5-2-6.2-.2C4.2 7 4.4 10 5.3 12.6c.8 2.4 1.2 6.4 2.8 6.4 1.2 0 1.4-2.8 2.4-4.2.5-.7 2.5-.7 3 0 1 1.4 1.2 4.2 2.4 4.2 1.6 0 2-4 2.8-6.4.9-2.6 1.1-5.6-.5-7.3-1.7-1.8-4.7-1.3-6.2.2Z" />
    </svg>
  );
}

interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
  className?: string;
}

export function BrandMark({
  size = "sm",
  inverted = false,
  className = "",
}: BrandMarkProps) {
  const boxSize =
    size === "lg"
      ? "h-11 w-11 rounded-xl"
      : size === "md"
        ? "h-10 w-10 rounded-md"
        : "h-7 w-7 rounded-md";
  const iconSize =
    size === "lg" ? "h-6 w-6" : size === "md" ? "h-5 w-5" : "h-4 w-4";
  const tone = inverted
    ? "border border-white/25 bg-white/10 text-white"
    : "bg-brand text-white";

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center ${boxSize} ${tone} ${className}`}
    >
      <ToothMark className={iconSize} />
    </span>
  );
}
