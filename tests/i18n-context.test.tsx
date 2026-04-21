import { renderHook } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { describe, expect, it } from "vitest";

import { I18nProvider, useI18n } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

describe("i18n context", () => {
  it("falls back to default metadata when the provider is missing", () => {
    const { result } = renderHook(() => useI18n());

    expect(result.current.language).toBe("en");
    expect(result.current.direction).toBe("ltr");
    expect(result.current.dictionary).toEqual({});
  });

  it("uses the provider language and direction when mounted", () => {
    const dictionary = {
      ...en,
      languageName: "Test Dictionary",
    };
    const wrapper = ({ children }: PropsWithChildren) => (
      <I18nProvider language="ar" dictionary={dictionary}>
        {children}
      </I18nProvider>
    );

    const { result } = renderHook(() => useI18n(), { wrapper });

    expect(result.current.language).toBe("ar");
    expect(result.current.direction).toBe("rtl");
    expect(result.current.dictionary.languageName).toBe(
      dictionary.languageName,
    );
  });
});
