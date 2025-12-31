import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

export function Spinner({ className }: { className?: string }) {
  const dictionary = useTranslations();
  return (
    <svg
      className={cn("animate-spin motion-reduce:animate-none", className)}
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      aria-label={dictionary.common.status.loadingIndicator}
    >
      <title>{dictionary.common.status.loadingIndicator}</title>
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
        fill="none"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}
