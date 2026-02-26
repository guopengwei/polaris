import type React from "react";

interface SettingRowProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function SettingRow({ title, description, action }: SettingRowProps) {
  return (
    <div className="flex flex-col items-start gap-4 px-4 py-5 sm:px-6 sm:py-6 md:flex-row md:items-center md:gap-10">
      <div className="flex-1">
        <div className="font-medium text-base leading-tight">{title}</div>
        <div className="mt-1.5 text-muted-foreground text-sm leading-relaxed">
          {description}
        </div>
      </div>
      {action && (
        <div className="w-full justify-items-end md:w-auto md:min-w-44">
          <div className="flex w-full justify-start md:justify-end">
            {action}
          </div>
        </div>
      )}
    </div>
  );
}
