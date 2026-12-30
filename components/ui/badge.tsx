import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-slate-100 text-slate-800 border border-slate-200/80",
        primary: "bg-blue-50 text-blue-700 border border-blue-200/80",
        verified: "bg-emerald-50 text-emerald-700 border border-emerald-200/80",
        greatPrice: "bg-emerald-600 text-white shadow-xs",
        outline: "border border-slate-200 bg-white text-slate-700",
        dark: "bg-slate-900/85 text-white backdrop-blur-sm",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
