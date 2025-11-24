import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";

type WorkspacePlaceholderPanelProps = {
  title: string;
  description: string;
};

export function WorkspacePlaceholderPanel({
  title,
  description,
}: WorkspacePlaceholderPanelProps) {
  return (
    <Card className="border-muted border-dashed">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="text-muted-foreground text-sm">
        {description}
      </CardContent>
    </Card>
  );
}
