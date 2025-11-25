/**
 * Unified breakpoint constants for mobile detection and responsive design.
 * These values align with Tailwind CSS default breakpoints.
 */
export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;

export type Breakpoint = keyof typeof BREAKPOINTS;

/**
 * Standard mobile breakpoint used across the app.
 * Use this for consistent mobile detection.
 */
export const MOBILE_BREAKPOINT = BREAKPOINTS.md; // 768px

/**
 * Touch target size constants following Apple/Android HIG.
 * @see https://developer.apple.com/design/human-interface-guidelines/accessibility#Buttons-and-controls
 * @see https://m3.material.io/foundations/accessible-design/accessibility-basics#a1586ab4-c283-4021-9e6d-a4daad021f39
 */
export const TOUCH_TARGET_MIN = 44; // Minimum accessible touch target (px)
export const TOUCH_TARGET_COMFORTABLE = 48; // Comfortable touch target (px)

/**
 * Animation timing for mobile devices.
 * Faster stagger delays for snappier feel on touch interfaces.
 */
export const MOBILE_STAGGER_DELAY = 0.05; // seconds
export const DESKTOP_STAGGER_DELAY = 0.12; // seconds

/**
 * Get appropriate stagger delay based on device type.
 */
export function getStaggerDelay(isMobile: boolean): number {
  return isMobile ? MOBILE_STAGGER_DELAY : DESKTOP_STAGGER_DELAY;
}
