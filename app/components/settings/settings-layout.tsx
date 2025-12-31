import { PageHeader } from "~/components/layout/page-header";

interface SettingsLayoutProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}

export function SettingsLayout({
  title,
  description,
  children,
}: SettingsLayoutProps) {
  return (
    <div className="flex flex-col">
      <PageHeader size="md" title={title} description={description} />
      <div className="divide-y divide-border/50">{children}</div>
    </div>
  );
}
