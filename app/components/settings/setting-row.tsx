import type React from "react";

interface SettingRowProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function SettingRow({ title, description, action }: SettingRowProps) {
  return (
    <div className="flex flex-col items-start gap-4 py-6 sm:flex-row sm:items-center sm:gap-16">
      <div className="flex-1">
        <div className="font-medium text-sm leading-none">{title}</div>
        <div className="mt-1.5 text-muted-foreground text-sm">
          {description}
        </div>
      </div>
      {action && (
        <div className="w-full justify-items-end sm:w-40 md:w-48">
          <div className="flex w-full justify-end">{action}</div>
        </div>
      )}
    </div>
  );
}
