export type ButtonVariant =
  "primary" | "secondary" | "accent" | "danger" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-navy text-white border-0 hover:bg-blue hover:shadow-raised active:bg-[#091931]",
  secondary:
    "bg-white text-navy border-2 border-navy hover:border-blue hover:text-blue hover:shadow-raised active:border-[#091931] active:text-[#091931]",
  accent:
    "bg-blue text-white border-0 hover:bg-blue-hover hover:shadow-raised active:bg-blue-hover",
  danger: "bg-error text-white border-0 hover:opacity-90 active:opacity-90",
  ghost: "bg-transparent text-navy border-0 hover:bg-bg-app active:bg-bg-app",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-6 text-base",
  lg: "h-14 px-8 text-base",
};

/** Button look for <Button> and for links that act as a call to action. */
export function buttonStyles(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className = "",
): string {
  return [
    "inline-flex items-center justify-center gap-2 font-semibold rounded-control",
    "whitespace-nowrap transition-all duration-100 cursor-pointer",
    "disabled:opacity-50 disabled:cursor-not-allowed",
    variantClasses[variant],
    sizeClasses[size],
    className,
  ].join(" ");
}
