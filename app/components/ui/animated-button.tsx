import { Slot } from "@radix-ui/react-slot";
import { type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { Children, forwardRef } from "react";
import type * as React from "react";

import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";
import { buttonVariants } from "~/components/ui/button";
import { tapScale } from "~/lib/motion/patterns";

interface AnimatedButtonProps
  extends Omit<HTMLMotionProps<"button">, "onDrag" | "onDragStart" | "onDragEnd" | "children">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  disableAnimation?: boolean;
  children?: React.ReactNode;
}

const AnimatedButton = forwardRef<HTMLButtonElement, AnimatedButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      loading = false,
      disableAnimation = false,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const { common } = useTranslations();
    if (import.meta.env.DEV && asChild) {
      const childCount = Children.count(children);
      if (childCount !== 1) {
        console.error(
          "AnimatedButton with asChild expects exactly one child element.",
          { childCount, children }
        );
      }
    }

    const motionProps = disableAnimation || disabled || loading ? {} : tapScale;

    if (asChild) {
      // Extract only standard button props for Slot
      const { values, initial, animate, exit, whileHover, whileTap, whileFocus, whileDrag, whileInView, variants, transition, ...buttonProps } = props as any;
      return (
        <Slot
          data-slot="button"
          className={cn(buttonVariants({ variant, size, className }))}
          {...buttonProps}
        >
          {children}
        </Slot>
      );
    }

    const Comp = motion.button;

    return (
      <Comp
        ref={ref}
        data-slot="button"
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={disabled || loading}
        {...motionProps}
        {...props}
      >
        {loading && (
          <>
            <Loader2 className="animate-spin" aria-hidden="true" />
            <span className="sr-only">
              {common.status.loadingIndicator ?? "Loading..."}
            </span>
          </>
        )}
        {children}
      </Comp>
    );
  }
);

AnimatedButton.displayName = "AnimatedButton";

export { AnimatedButton };
