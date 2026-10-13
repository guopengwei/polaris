import { useState } from "react";
import { useRevalidator } from "react-router";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";

const DEFAULT_INTERVAL = 20_000;

type MessagePollingPayload = {
  updatedThreadIds?: string[];
  totalUnread?: number;
  cursor?: number;
};

/**
 * Polls for message thread updates using a targeted resource route.
 * Triggers a full revalidation only when the server reports changes.
 */
export function useMessagePolling(interval = DEFAULT_INTERVAL): {
  hasUpdates: boolean;
} {
  const revalidator = useRevalidator();
  const [cursor, setCursor] = useState(0);
  const [hasUpdates, setHasUpdates] = useState(false);

  useTargetedPolling<MessagePollingPayload>({
    url: `/api/poll/messages?cursor=${cursor}`,
    intervals: {
      shortMs: interval,
      mediumMs: interval,
      longMs: interval,
    },
    onData: (payload) => {
      if (payload.cursor !== undefined) setCursor(payload.cursor);
      if (!payload?.updatedThreadIds || payload.updatedThreadIds.length === 0) {
        return;
      }
      setHasUpdates(true);
      revalidator.revalidate();
    },
  });

  return { hasUpdates };
}
