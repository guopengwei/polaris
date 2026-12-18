import { useCopy } from "./language";

export function ReplyStamp({
  repliedBy,
  repliedAt,
}: {
  repliedBy: string;
  repliedAt: number;
}) {
  const { t } = useCopy();
  const iso = new Date(repliedAt * 1000).toISOString();
  return (
    <span>
      <strong>
        {t("Reply from", "回复人", "رد من")} <bdi>{repliedBy}</bdi>
      </strong>
      <br />
      <time dir="ltr" dateTime={iso}>
        {iso.slice(0, 19).replace("T", " ")}
        {"\u00a0UTC"}
      </time>
    </span>
  );
}
