import { act, create } from "react-test-renderer";
import { describe, expect, it } from "vitest";

import {
  type I18nContextValue,
  I18nProvider,
  useI18n,
} from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

function ReadI18n({ onRead }: { onRead: (value: I18nContextValue) => void }) {
  onRead(useI18n());
  return null;
}

describe("i18n context", () => {
  it("falls back to English when the provider is missing", () => {
    let seen!: I18nContextValue;

    act(() => {
      create(
        <ReadI18n
          onRead={(value) => {
            seen = value;
          }}
        />,
      );
    });

    expect(seen.language).toBe("en");
    expect(seen.direction).toBe("ltr");
    expect(seen.dictionary.common.home).toBe("Home");
  });

  it("uses the provider language and direction when mounted", () => {
    let seen!: I18nContextValue;
    const dictionary = {
      ...en,
      languageName: "Test Dictionary",
    };

    act(() => {
      create(
        <I18nProvider language="ar" dictionary={dictionary}>
          <ReadI18n
            onRead={(value) => {
              seen = value;
            }}
          />
        </I18nProvider>,
      );
    });

    expect(seen.language).toBe("ar");
    expect(seen.direction).toBe("rtl");
    expect(seen.dictionary.languageName).toBe(dictionary.languageName);
  });
});
