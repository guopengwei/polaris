import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ConversationLayout } from "~/components/messaging/redesign/conversation-layout";

describe("ConversationLayout", () => {
  it("uses the dynamic viewport and does not nest a main landmark", () => {
    const { container } = render(
      <ConversationLayout
        sidebar={<div>Threads</div>}
        isSidebarOpen={true}
      >
        <div>Conversation</div>
      </ConversationLayout>,
    );

    const layout = container.firstElementChild as HTMLElement;
    expect(layout.className).toContain("100dvh");
    expect(layout.className).toContain("safe-area-inset-bottom");
    expect(container.querySelector("main")).toBeNull();
  });
});
