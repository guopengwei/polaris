import type { KeyboardEvent } from "react";

export function handleAssistantComposerKeyDown(
  event: KeyboardEvent<HTMLTextAreaElement>,
  canSubmit: boolean,
) {
  if (
    event.key !== "Enter" ||
    event.shiftKey ||
    event.nativeEvent.isComposing ||
    // Safari may report Enter with composition cleared during candidate confirmation.
    event.nativeEvent.keyCode === 229
  ) {
    return;
  }
  event.preventDefault();
  if (canSubmit) event.currentTarget.form?.requestSubmit();
}
