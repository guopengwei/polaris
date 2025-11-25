import type * as React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { forwardRef, useState } from "react";
import { cn } from "~/lib/utils";

interface AnimatedInputProps extends Omit<HTMLMotionProps<"input">, "onDrag" | "onDragStart" | "onDragEnd"> {
  error?: boolean;
  success?: boolean;
  showErrorAnimation?: boolean;
}

const AnimatedInput = forwardRef<HTMLInputElement, AnimatedInputProps>(
  ({ className, type, error, success, showErrorAnimation = true, ...props }, ref) => {
    const [isFocused, setIsFocused] = useState(false);

    return (
      <motion.div
        className="relative"
        animate={
          showErrorAnimation && error
            ? {
                x: [0, -10, 10, -10, 10, 0],
              }
            : undefined
        }
        transition={{
          duration: 0.5,
          ease: "easeInOut",
        }}
      >
        <motion.input
          ref={ref}
          type={type}
          data-slot="input"
          className={cn(
            "flex h-11 w-full min-w-0 rounded-md border border-input bg-transparent px-4 py-2.5 text-base shadow-xs outline-none transition-[color,box-shadow,border-color] selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:font-medium file:text-foreground file:text-sm placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:h-9 md:px-3 md:py-1 md:text-sm",
            "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
            error &&
              "border-destructive ring-destructive/20 dark:ring-destructive/40",
            success &&
              "border-green-500 ring-green-500/20 dark:ring-green-500/40",
            className
          )}
          onFocus={(e) => {
            setIsFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            props.onBlur?.(e);
          }}
          animate={{
            scale: isFocused ? 1.01 : 1,
          }}
          transition={{
            type: "spring",
            stiffness: 300,
            damping: 25,
          }}
          {...props}
        />
        {success && (
          <motion.div
            className="absolute right-3 top-1/2 -translate-y-1/2"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 400,
              damping: 20,
            }}
          >
            <svg
              className="h-4 w-4 text-green-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <motion.path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.3, delay: 0.1 }}
              />
            </svg>
          </motion.div>
        )}
      </motion.div>
    );
  }
);

AnimatedInput.displayName = "AnimatedInput";

export { AnimatedInput };
