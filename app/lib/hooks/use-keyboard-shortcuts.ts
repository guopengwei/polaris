import { useCallback, useEffect } from "react";
import { cn } from "~/lib/utils";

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

// Predefined common shortcuts
export const commonShortcuts = {
  // Navigation
  goToDashboard: {
    key: "g",
    shiftKey: true,
    description: "Go to Dashboard",
  },
  goToDocuments: {
    key: "d",
    shiftKey: true,
    description: "Go to Documents",
  },
  goToMessages: {
    key: "m",
    shiftKey: true,
    description: "Go to Messages",
  },
  goToSettings: {
    key: ",",
    description: "Go to Settings",
  },

  // Actions
  search: {
    key: "k",
    ctrlKey: true,
    metaKey: true,
    description: "Search",
  },
  newDocument: {
    key: "n",
    shiftKey: true,
    description: "New Document",
  },
  refresh: {
    key: "r",
    ctrlKey: true,
    metaKey: true,
    description: "Refresh",
  },

  // Interface
  toggleTheme: {
    key: "t",
    shiftKey: true,
    description: "Toggle Theme",
  },
  showHelp: {
    key: "?",
    description: "Show Help",
  },
  escape: {
    key: "Escape",
    description: "Escape/Cancel",
  },
} as const;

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
  const shortcuts: KeyboardShortcut[] = [
    {
      ...commonShortcuts.goToDashboard,
      action: () => onNavigate?.("/dashboard"),
    },
    {
      ...commonShortcuts.goToDocuments,
      action: () => onNavigate?.("/dashboard/documents"),
    },
    {
      ...commonShortcuts.goToMessages,
      action: () => onNavigate?.("/dashboard/messages"),
    },
    {
      ...commonShortcuts.goToSettings,
      action: () => onNavigate?.("/dashboard/settings"),
    },
    {
      ...commonShortcuts.search,
      action: onSearch || (() => {}),
    },
    {
      ...commonShortcuts.newDocument,
      action: onNewDocument || (() => {}),
    },
    {
      ...commonShortcuts.toggleTheme,
      action: onToggleTheme || (() => {}),
    },
    {
      ...commonShortcuts.showHelp,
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
  const shortcuts: KeyboardShortcut[] = [
    {
      key: "Enter",
      ctrlKey: true,
      action: onSubmit || (() => {}),
      description: "Submit form",
    },
    {
      key: "Escape",
      action: onCancel || (() => {}),
      description: "Cancel",
    },
    {
      key: "r",
      altKey: true,
      action: onReset || (() => {}),
      description: "Reset form",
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
  const shortcuts: KeyboardShortcut[] = [
    {
      key: "ArrowDown",
      action: onNextRow || (() => {}),
      description: "Next row",
    },
    {
      key: "ArrowUp",
      action: onPreviousRow || (() => {}),
      description: "Previous row",
    },
    {
      key: "Home",
      action: onFirstRow || (() => {}),
      description: "First row",
    },
    {
      key: "End",
      action: onLastRow || (() => {}),
      description: "Last row",
    },
    {
      key: " ",
      action: onSelectRow || (() => {}),
      description: "Select row",
    },
    {
      key: "Enter",
      action: onOpenRow || (() => {}),
      description: "Open row",
    },
  ];

  useKeyboardShortcuts({ shortcuts });
}
