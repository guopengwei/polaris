import { useCallback, useEffect } from "react";
import { useTranslations } from "~/lib/i18n/context";

interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  action: () => void;
  description: string;
  enabled?: boolean;
}

interface KeyboardShortcutsOptions {
  shortcuts: KeyboardShortcut[];
  enabled?: boolean;
  preventDefault?: boolean;
}

export function useKeyboardShortcuts({
  shortcuts,
  enabled = true,
  preventDefault = true,
}: KeyboardShortcutsOptions) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      // Don't trigger shortcuts when user is typing in input fields
      const target = event.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.contentEditable === "true"
      ) {
        return;
      }

      const matchingShortcut = shortcuts.find((shortcut) => {
        if (shortcut.enabled === false) return false;

        return (
          event.key.toLowerCase() === shortcut.key.toLowerCase() &&
          !!event.ctrlKey === !!shortcut.ctrlKey &&
          !!event.metaKey === !!shortcut.metaKey &&
          !!event.shiftKey === !!shortcut.shiftKey &&
          !!event.altKey === !!shortcut.altKey
        );
      });

      if (matchingShortcut) {
        if (preventDefault) {
          event.preventDefault();
        }
        matchingShortcut.action();
      }
    },
    [shortcuts, enabled, preventDefault],
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleKeyDown]);
}

// Hook for application-wide shortcuts
export function useAppShortcuts({
  onNavigate,
  onSearch,
  onNewDocument,
  onToggleTheme,
  onShowHelp,
}: {
  onNavigate?: (path: string) => void;
  onSearch?: () => void;
  onNewDocument?: () => void;
  onToggleTheme?: () => void;
  onShowHelp?: () => void;
}) {
  const { common } = useTranslations();
  const d = common.shortcuts.descriptions;
  const shortcuts: KeyboardShortcut[] = [
    {
      key: "g",
      shiftKey: true,
      description: d.goToDashboard,
      action: () => onNavigate?.("/dashboard"),
    },
    {
      key: "d",
      shiftKey: true,
      description: d.goToDocuments,
      action: () => onNavigate?.("/dashboard/documents"),
    },
    {
      key: "m",
      shiftKey: true,
      description: d.goToMessages,
      action: () => onNavigate?.("/dashboard/messages"),
    },
    {
      key: ",",
      description: d.goToSettings,
      action: () => onNavigate?.("/dashboard/settings"),
    },
    {
      key: "k",
      ctrlKey: true,
      metaKey: true,
      description: d.search,
      action: onSearch || (() => {}),
    },
    {
      key: "n",
      shiftKey: true,
      description: d.newDocument,
      action: onNewDocument || (() => {}),
    },
    {
      key: "t",
      shiftKey: true,
      description: d.toggleTheme,
      action: onToggleTheme || (() => {}),
    },
    {
      key: "?",
      description: d.showHelp,
      action: onShowHelp || (() => {}),
    },
  ];

  useKeyboardShortcuts({ shortcuts });
}

// Export ShortcutHelp component from separate file
export { ShortcutHelp } from "~/components/ui/shortcut-help";

// Hook for form-specific shortcuts
export function useFormShortcuts({
  onSubmit,
  onCancel,
  onReset,
}: {
  onSubmit?: () => void;
  onCancel?: () => void;
  onReset?: () => void;
}) {
  const { common } = useTranslations();
  const d = common.shortcuts.descriptions;
  const shortcuts: KeyboardShortcut[] = [
    {
      key: "Enter",
      ctrlKey: true,
      action: onSubmit || (() => {}),
      description: d.formSubmit,
    },
    {
      key: "Escape",
      action: onCancel || (() => {}),
      description: d.formCancel,
    },
    {
      key: "r",
      altKey: true,
      action: onReset || (() => {}),
      description: d.formReset,
    },
  ];

  useKeyboardShortcuts({ shortcuts });
}

// Hook for table/list navigation shortcuts
export function useTableShortcuts({
  onNextRow,
  onPreviousRow,
  onFirstRow,
  onLastRow,
  onSelectRow,
  onOpenRow,
}: {
  onNextRow?: () => void;
  onPreviousRow?: () => void;
  onFirstRow?: () => void;
  onLastRow?: () => void;
  onSelectRow?: () => void;
  onOpenRow?: () => void;
}) {
  const { common } = useTranslations();
  const d = common.shortcuts.descriptions.table;
  const shortcuts: KeyboardShortcut[] = [
    {
      key: "ArrowDown",
      action: onNextRow || (() => {}),
      description: d.next,
    },
    {
      key: "ArrowUp",
      action: onPreviousRow || (() => {}),
      description: d.previous,
    },
    {
      key: "Home",
      action: onFirstRow || (() => {}),
      description: d.first,
    },
    {
      key: "End",
      action: onLastRow || (() => {}),
      description: d.last,
    },
    {
      key: " ",
      action: onSelectRow || (() => {}),
      description: d.select,
    },
    {
      key: "Enter",
      action: onOpenRow || (() => {}),
      description: d.open,
    },
  ];

  useKeyboardShortcuts({ shortcuts });
}
