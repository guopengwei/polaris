import * as SheetPrimitive from "@radix-ui/react-dialog";
import { XIcon } from "lucide-react";
import {
  motion,
  type PanInfo,
  type Variants,
  useAnimation,
} from "framer-motion";
import * as React from "react";

import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";
import { modalBackdrop, sheetSlideLeft, sheetSlideRight } from "~/lib/motion/patterns";

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay data-slot="sheet-overlay" {...props}>
      <motion.div
        className={cn("fixed inset-0 z-50 bg-black/50", className)}
        variants={modalBackdrop}
        initial="hidden"
        animate="show"
        exit="exit"
      />
    </SheetPrimitive.Overlay>
  );
}

// Sheet slide variants for different directions
const sheetSlideTop: Variants = {
  hidden: { y: "-100%" },
  show: { y: 0, transition: { type: "spring", stiffness: 300, damping: 30 } },
  exit: { y: "-100%", transition: { duration: 0.2 } },
};

const sheetSlideBottom: Variants = {
  hidden: { y: "100%" },
  show: { y: 0, transition: { type: "spring", stiffness: 300, damping: 30 } },
  exit: { y: "100%", transition: { duration: 0.2 } },
};

function SheetContent({
  className,
  children,
  side = "right",
  onOpenChange,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left";
  onOpenChange?: (open: boolean) => void;
}) {
  const { common } = useTranslations();
  const {
    onDrag: _onDrag,
    onDragStart: _onDragStart,
    onDragEnd: _onDragEnd,
    onAnimationStart: _onAnimationStart,
    onAnimationIteration: _onAnimationIteration,
    onAnimationEnd: _onAnimationEnd,
    ...contentProps
  } = props;

  const controls = useAnimation();

  const variants: Variants =
    side === "left"
      ? sheetSlideRight
      : side === "right"
      ? sheetSlideLeft
      : side === "top"
      ? sheetSlideTop
      : sheetSlideBottom;

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    // Only handle drag for bottom sheets
    if (side !== "bottom") return;

    const shouldClose = info.offset.y > 100 || info.velocity.y > 500;

    if (shouldClose) {
      controls.start("exit").then(() => {
        onOpenChange?.(false);
      });
    } else {
      controls.start("show");
    }
  };

  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content {...contentProps}>
        <motion.div
          data-slot="sheet-content"
          className={cn(
            "fixed z-50 flex flex-col gap-4 bg-background shadow-lg",
            side === "right" && "inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm",
            side === "left" && "inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm",
            side === "top" && "inset-x-0 top-0 h-auto border-b",
            side === "bottom" && "inset-x-0 bottom-0 h-auto max-h-[90vh] border-t rounded-t-xl pb-safe",
            className,
          )}
          variants={variants}
          initial="hidden"
          animate={controls}
          exit="exit"
          drag={side === "bottom" ? "y" : undefined}
          dragConstraints={{ top: 0 }}
          dragElastic={{ top: 0, bottom: 0.2 }}
          onDragEnd={handleDragEnd}
          onAnimationComplete={() => controls.start("show")}
        >
          {/* Drag handle for bottom sheets */}
          {side === "bottom" && (
            <div className="flex justify-center pt-2 pb-1">
              <div className="h-1.5 w-12 rounded-full bg-muted-foreground/20" />
            </div>
          )}
          {children}
          <SheetPrimitive.Close className="absolute top-4 right-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-secondary">
            <XIcon className="size-4" />
            <span className="sr-only">
              {common.actions.close ?? "Close"}
            </span>
          </SheetPrimitive.Close>
        </motion.div>
      </SheetPrimitive.Content>
    </SheetPortal>
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-1.5 p-4", className)}
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  );
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("font-semibold text-foreground", className)}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
};
