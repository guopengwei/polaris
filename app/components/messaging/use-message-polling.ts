import { useState } from "react";
import { useRevalidator } from "react-router";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";

const DEFAULT_INTERVAL = 20_000;

type MessagePollingPayload = {
  updatedThreadIds?: string[];
  totalUnread?: number;
};

/**
 * Polls for message thread updates using a targeted resource route.
 * Triggers a full revalidation only when the server reports changes.
 */
export function useMessagePolling(interval = DEFAULT_INTERVAL): {
  hasUpdates: boolean;
} {
  const revalidator = useRevalidator();
  const [since, setSince] = useState(() => new Date().toISOString());
  const [hasUpdates, setHasUpdates] = useState(false);

  useTargetedPolling<MessagePollingPayload>({
    url: `/api/poll/messages?since=${encodeURIComponent(since)}`,
    intervals: {
      shortMs: interval,
      mediumMs: interval,
      longMs: interval,
    },
    onData: (payload) => {
      if (!payload?.updatedThreadIds || payload.updatedThreadIds.length === 0) {
        return;
      }
      setHasUpdates(true);
      setSince(new Date().toISOString());
      revalidator.revalidate();
    },
  });

  return { hasUpdates };
}
