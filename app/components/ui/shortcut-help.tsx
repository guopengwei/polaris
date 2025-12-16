import { useTranslations } from "~/lib/i18n/context";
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

interface ShortcutHelpProps {
  shortcuts: KeyboardShortcut[];
  className?: string;
}

export function ShortcutHelp({ shortcuts, className }: ShortcutHelpProps) {
  const { common } = useTranslations();
  const formatKey = (shortcut: KeyboardShortcut) => {
    const keys = [];

    if (shortcut.ctrlKey) keys.push("Ctrl");
    if (shortcut.metaKey) keys.push("Cmd");
    if (shortcut.altKey) keys.push("Alt");
    if (shortcut.shiftKey) keys.push("Shift");

    keys.push(shortcut.key.toUpperCase());

    return keys.join(" + ");
  };

  const enabledShortcuts = shortcuts.filter(s => s.enabled !== false);

  return (
    <div className={className}>
      <h3 className="font-semibold mb-3">
        {common.shortcuts.heading}
      </h3>
      <div className="space-y-2">
        {enabledShortcuts.map((shortcut, index) => (
          <div key={index} className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">{shortcut.description}</span>
            <kbd className="px-2 py-1 bg-muted border rounded text-xs font-mono">
              {formatKey(shortcut)}
            </kbd>
          </div>
        ))}
      </div>
    </div>
  );
}
