import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PrivateSite } from "~/v2/language";
import { TrialsExplorer } from "~/v2/trials-explorer";

it("shows only reviewed query terms before explicit consent", () => {
  render(
    <PrivateSite.Provider value={true}>
      <TrialsExplorer
        caseId="mei"
        refresh={vi.fn()}
        save={vi.fn()}
        busy={false}
        data={{
          history: [],
          snapshot: null,
          sources: [],
          condition: "Breast cancer private label",
          stale: false,
          current: null,
        }}
      />
    </PrivateSite.Provider>,
  );
  expect(screen.queryByText(/private label/)).toBeNull();
  const send = screen.getByRole("button", {
    name: "Search ClinicalTrials.gov",
  }) as HTMLButtonElement;
  expect(send.disabled).toBe(true);
  fireEvent.click(screen.getByLabelText(/Send these terms/));
  expect(send.disabled).toBe(false);
  fireEvent.change(screen.getByLabelText("Condition"), {
    target: { value: "lung" },
  });
  expect(send.disabled).toBe(true);
});

it("saves just the chosen question from a saved study", async () => {
  const save = vi.fn(async () => true);
  const question = "Which records would clarify this criterion?";
  render(
    <PrivateSite.Provider value={true}>
      <TrialsExplorer
        caseId="mei"
        refresh={vi.fn()}
        save={save}
        busy={false}
        data={{
          history: [],
          snapshot: "s",
          sources: [],
          condition: null,
          stale: false,
          current: {
            id: "search",
            created: 1,
            more: 0,
            terms: {
              condition: "lung",
              location: "",
              markers: [],
              recruiting: false,
            },
            studies: [
              {
                nct: "NCT12345678",
                title: "Study",
                status: "RECRUITING",
                sponsor: undefined,
                phases: [],
                conditions: [],
                interventions: [],
                locations: [],
                criteria: "Prior surgery",
                version: "version",
                min: undefined,
                max: undefined,
                sex: undefined,
                assessment: {
                  version: "saved",
                  language: "en",
                  time: 1,
                  decisions: ["private"],
                  points: [
                    {
                      criterion: "Prior surgery",
                      direction: "unknown",
                      status: "unclear",
                      citation: null,
                      quote: "",
                      source: -1,
                      offset: 0,
                      summary: "Details are missing.",
                      question,
                    },
                  ],
                },
              },
            ],
          },
        }}
      />
    </PrivateSite.Provider>,
  );
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getByRole("button", { name: "Save question to Care Plan" }),
  );
  await screen.findByText("Saved to Care Plan");
  expect(save).toHaveBeenCalledWith(
    { kind: "question", text: question },
    "Saved to Care Plan",
  );
});
