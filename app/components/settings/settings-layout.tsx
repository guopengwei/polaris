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
    <div className="flex flex-col gap-4 pb-6">
      <PageHeader
        size="md"
        title={title}
        description={description}
        mobilePresentation="shell"
      />
      <div className="overflow-hidden border-border border-y bg-background md:rounded-2xl md:border md:shadow-sm">
        <div className="divide-y divide-border/50">{children}</div>
      </div>
    </div>
  );
}
