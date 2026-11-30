import { describe, expect, it, vi } from "vitest";
import { AppInfo } from "~/lib/config";
import { ar } from "~/lib/i18n/locales/ar";
import { en } from "~/lib/i18n/locales/en";
import { zh } from "~/lib/i18n/locales/zh";
import { meta as contactMeta } from "~/routes/contact";
import { meta as featuresMeta } from "~/routes/features";

vi.mock("~/middlewares/auth-guard", () => ({ requireUser: vi.fn() }));

const pages = [
  ["contact", contactMeta, "summary"],
  ["features", featuresMeta, "summary_large_image"],
] as const;

describe.each(pages)("%s metadata", (page, meta, card) => {
  it.each([
    { matches: [] },
    { matches: [{ id: "root", data: { dictionary: "invalid" } }] },
    {
      matches: [
        {
          id: "root",
          data: {
            dictionary: { common: {}, staticPages: { [page]: { meta: {} } } },
          },
        },
      ],
    },
    {
      matches: [
        {
          id: "root",
          data: {
            dictionary: {
              common: {},
              staticPages: { [page]: { meta: { title: 3 } } },
            },
          },
        },
      ],
    },
  ])(
    "renders the application title when root data is unavailable %#",
    ({ matches }) => {
      expect(Reflect.apply(meta, undefined, [{ matches }])).toEqual([
        { title: AppInfo.name },
      ]);
    },
  );

  it.each([en, zh, ar])(
    "preserves localized descriptors and order %#",
    (dictionary) => {
      const matches = [{ id: "root", data: { dictionary } }];
      const copy = dictionary.staticPages[page].meta;
      const title = copy.title.replace("{app}", AppInfo.name);
      const url = `https://polaris.dpath.ai/${page}`;
      expect(Reflect.apply(meta, undefined, [{ matches }])).toEqual([
        { title },
        { name: "description", content: copy.description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { property: "og:title", content: title },
        { property: "og:description", content: copy.description },
        { name: "twitter:card", content: card },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: copy.description },
        { tagName: "link", rel: "canonical", href: url },
      ]);
    },
  );
});

it.each([[], [{ id: "root", data: { dictionary: en } }]])(
  "prefers the child loader title when root data changes %#",
  async (...matches) => {
    const { meta } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/biomarkers"
    );
    expect(
      Reflect.apply(meta, undefined, [
        { matches, data: { metaTitle: "Loader title" } },
      ]),
    ).toEqual([{ title: "Loader title" }]);
  },
);
