import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { getAcuteRiskResponse } from "~/lib/clinical/acute-risk";
import { PrivateSite } from "~/v2/language";
import { RecordAssistant } from "~/v2/record-assistant";

it("provides immediate offline urgent help and never sends on typing", () => {
  const refresh = vi.fn();
  render(
    <PrivateSite.Provider value={true}>
      <RecordAssistant
        caseId="mei"
        save={vi.fn()}
        refresh={refresh}
        busy={false}
        data={{
          page: 0,
          more: false,
          history: [],
          snapshot: "s",
          sources: [],
          stale: null,
          current: {
            id: "thread",
            title: null,
            sources: [],
            messages: [],
            revision: 0,
          },
        }}
      />
    </PrivateSite.Provider>,
  );
  fireEvent.change(screen.getByRole("textbox", { name: "Message" }), {
    target: { value: "I cannot breathe" },
  });
  expect(
    screen.getAllByText(getAcuteRiskResponse("en")).length,
  ).toBeGreaterThan(0);
  expect(refresh).not.toHaveBeenCalled();
});
