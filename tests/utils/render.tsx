import {
  type RenderOptions,
  render as testingLibraryRender,
} from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { TooltipProvider } from "~/components/ui/tooltip";
import { I18nProvider } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";
export function render(
  ui: ReactElement,
  options: RenderOptions & { language?: LanguageCode } = {},
) {
  const { language = "en", wrapper: Wrapper, ...rest } = options;
  return testingLibraryRender(ui, {
    ...rest,
    wrapper: ({ children }: { children: ReactNode }) => (
      <I18nProvider
        language={language}
        dictionary={getMergedDictionary(language)}
      >
        <TooltipProvider>
          {Wrapper ? <Wrapper>{children}</Wrapper> : children}
        </TooltipProvider>
      </I18nProvider>
    ),
  });
}
