import { act, create } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    useRevalidator: () => ({ revalidate: vi.fn() }),
    // biome-ignore lint/suspicious/noExplicitAny: mock
    Link: ({ children }: any) => <a href="/">{children}</a>,
  };
});

vi.mock("~/components/admin/caregivers/professional-membership-toggle", () => ({
  ProfessionalMembershipToggle: ({
    initialProfessional,
    membershipLabel,
  }: {
    initialProfessional: boolean;
    membershipLabel?: string;
  }) => (
    <div>
      {membershipLabel}
      {initialProfessional ? "Pro" : "Not Professional"}
    </div>
  ),
}));

vi.mock("~/components/admin/mobile-data-cards", () => ({
  ResponsiveDataTable: ({
    table,
    renderCard,
  }: {
    table: { getRowModel: () => { rows: Array<unknown> } };
    renderCard: (row: unknown) => React.ReactNode;
  }) => (
    <div>
      {table.getRowModel().rows.map((row, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: mock
        <div key={index}>{renderCard(row)}</div>
      ))}
    </div>
  ),
}));

it("renders membership controls in both desktop and mobile list surfaces", async () => {
  const { CaregiversTable } = await import(
    "~/components/admin/caregivers/caregivers-table"
  );

  let renderer: ReturnType<typeof create> | undefined;
  act(() => {
    renderer = create(
      <I18nProvider language="en" dictionary={en}>
        <CaregiversTable
          data={[
            {
              id: "caregiver-1",
              name: "KC Chan",
              email: "kc@example.com",
              emailVerified: true,
              role: "caregiver_support",
              isProfessional: false,
              banned: false,
              createdAt: new Date("2026-03-01T00:00:00.000Z"),
              updatedAt: new Date("2026-03-01T00:00:00.000Z"),
              patients: { active: 0, pending: 0 },
            },
          ]}
          onDelete={() => {}}
        />
      </I18nProvider>,
    );
  });

  if (!renderer) throw new Error("Renderer undefined");

  const tree = JSON.stringify(renderer.toJSON());
  expect(tree).toContain(en.admin.caregivers.table.columns.professional);
  expect(tree).toContain(en.admin.caregivers.detail.professionalLabel);
  expect(tree).toContain(en.admin.caregivers.table.filters.notProfessional);
});
