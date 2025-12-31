import { useEffect, useRef, useState } from "react";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

interface ProgressiveImageProps {
  src: string;
  alt: string;
  placeholderSrc?: string;
  className?: string;
  containerClassName?: string;
  aspectRatio?: string;
  fadeInDuration?: number;
  lazy?: boolean;
  onLoad?: () => void;
  onError?: () => void;
  priority?: boolean;
}

export function ProgressiveImage({
  src,
  alt,
  placeholderSrc,
  className,
  containerClassName,
  aspectRatio = "aspect-video",
  fadeInDuration = 500,
  lazy = true,
  onLoad,
  onError,
  priority = false,
}: ProgressiveImageProps) {
  const { common } = useTranslations();
  const [imageState, setImageState] = useState<
    "loading" | "loaded" | "error"
  >("loading");
  const [currentSrc, setCurrentSrc] = useState(placeholderSrc || "");
  const imgRef = useRef<HTMLImageElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    if (!priority && lazy && imgRef.current) {
      // Set up intersection observer for lazy loading
      observerRef.current = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              loadImage();
              observerRef.current?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: "50px" }
      );

      observerRef.current.observe(imgRef.current);
    } else if (priority || !lazy) {
      loadImage();
    }

    return () => {
      observerRef.current?.disconnect();
    };
  }, [src, lazy, priority]);

  const loadImage = () => {
    const img = new Image();

    img.onload = () => {
      setCurrentSrc(src);
      setImageState("loaded");
      onLoad?.();
    };

    img.onerror = () => {
      setImageState("error");
      onError?.();
    };

    img.src = src;
  };

  const getPlaceholderStyle = () => {
    if (!placeholderSrc || imageState === "loaded") return {};

    return {
      backgroundImage: placeholderSrc ? `url(${placeholderSrc})` : undefined,
      backgroundSize: "cover",
      backgroundPosition: "center",
      filter: "blur(10px)",
      transform: "scale(1.1)",
    };
  };

  const getImageStyle = () => {
    const baseStyle: React.CSSProperties = {
      transition: `opacity ${fadeInDuration}ms ease-in-out`,
    };

    if (imageState === "loaded") {
      baseStyle.opacity = 1;
    } else if (imageState === "loading") {
      baseStyle.opacity = 0;
    }

    return baseStyle;
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-muted",
        aspectRatio,
        containerClassName
      )}
      style={getPlaceholderStyle()}
    >
      {/* Loading skeleton */}
      {imageState === "loading" && (
        <div className="absolute inset-0 animate-pulse motion-reduce:animate-none bg-muted" />
      )}

      {/* Error fallback */}
      {imageState === "error" && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted text-muted-foreground">
          <div className="text-center">
            <svg
              className="mx-auto h-8 w-8 opacity-50"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="mt-1 text-xs">{common.messages.failedToLoadImage}</p>
          </div>
        </div>
      )}

      {/* Main image */}
      <img
        ref={imgRef}
        src={currentSrc}
        alt={alt}
        className={cn(
          "h-full w-full object-cover",
          imageState === "loaded" && "duration-500",
          className
        )}
        style={getImageStyle()}
        loading={lazy && !priority ? "lazy" : "eager"}
      />
    </div>
  );
}

// Optimized image component for avatar/profile images
interface OptimizedAvatarProps {
  src?: string;
  alt: string;
  size?: "sm" | "md" | "lg" | "xl";
  fallback?: string;
  className?: string;
}

export function OptimizedAvatar({
  src,
  alt,
  size = "md",
  fallback,
  className,
}: OptimizedAvatarProps) {
  const [imageState, setImageState] = useState<"loading" | "loaded" | "error">(
    src ? "loading" : "error"
  );

  useEffect(() => {
    if (!src) {
      setImageState("error");
      return;
    }

    const img = new Image();
    img.onload = () => setImageState("loaded");
    img.onerror = () => setImageState("error");
    img.src = src;
  }, [src]);

  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
    xl: "h-16 w-16",
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (imageState === "error" || !src) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-full bg-muted text-muted-foreground font-medium",
          sizeClasses[size],
          className
        )}
      >
        {fallback ? getInitials(fallback) : (
          <svg className="h-1/2 w-1/2" fill="currentColor" viewBox="0 0 24 24">
            <path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-full bg-muted",
        sizeClasses[size],
        className
      )}
    >
      {imageState === "loading" && (
        <div className="absolute inset-0 animate-pulse motion-reduce:animate-none bg-muted" />
      )}
      <img
        src={src}
        alt={alt}
        className={cn(
          "h-full w-full object-cover",
          imageState === "loaded" &&
            "animate-in fade-in duration-300 motion-reduce:animate-none"
        )}
        loading="lazy"
      />
    </div>
  );
}

// Gallery component with lazy loading
interface ImageGalleryProps {
  images: Array<{
    src: string;
    alt: string;
    placeholder?: string;
  }>;
  className?: string;
  aspectRatio?: string;
  columns?: number;
}

export function ImageGallery({
  images,
  className,
  aspectRatio = "aspect-video",
  columns = 3,
}: ImageGalleryProps) {
  return (
    <div
      className={cn(
        "grid gap-4",
        columns === 1 && "grid-cols-1",
        columns === 2 && "grid-cols-2",
        columns === 3 && "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
        columns === 4 && "grid-cols-2 lg:grid-cols-4",
        className
      )}
    >
      {images.map((image, index) => (
        <ProgressiveImage
          key={`${image.src}-${index}`}
          src={image.src}
          alt={image.alt}
          placeholderSrc={image.placeholder}
          aspectRatio={aspectRatio}
          lazy={index > 2} // Load first 3 images immediately
          priority={index < 2} // Prioritize first 2 images
        />
      ))}
    </div>
  );
}
