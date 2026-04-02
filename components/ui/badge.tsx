import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "gold" | "silver" | "diamond";
  className?: string;
}

export function Badge({ children, variant = "default", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
        {
          "bg-neutral-100 text-neutral-700": variant === "default",
          "bg-emerald-100 text-emerald-700": variant === "success",
          "bg-amber-100 text-amber-700": variant === "warning",
          "bg-red-100 text-red-700": variant === "danger",
          "bg-yellow-100 text-yellow-800": variant === "gold",
          "bg-slate-100 text-slate-600": variant === "silver",
          "bg-blue-100 text-blue-700": variant === "diamond",
        },
        className
      )}
    >
      {children}
    </span>
  );
}
