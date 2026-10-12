import { renderHook } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { describe, expect, it } from "vitest";

import {
  I18nProvider,
  useI18n,
  useOptionalTranslations,
} from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

describe("i18n context", () => {
  it("exposes missing translations explicitly for the root error shell", () => {
    const { result } = renderHook(() => useOptionalTranslations());
    expect(result.current).toBeUndefined();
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
