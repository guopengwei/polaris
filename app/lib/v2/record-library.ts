export type PhotoIndex = {
  title: string;
  hospital: string;
  reportDate: string;
  findings: string[];
};

export function filenameDate(filename: string | null) {
  const found = filename?.match(
    /(?:^|\D)((?:19|20)\d{2})[ ._年/-]?(0[1-9]|1[0-2])[ ._月/-]?(0[1-9]|[12]\d|3[01])(?:\D|$)/,
  );
  if (!found) return undefined;
  const iso = `${found[1]}-${found[2]}-${found[3]}`;
  return new Date(iso).toISOString().startsWith(iso) ? iso : undefined;
}

export function recordDate(d: {
  date: string | null;
  filename: string | null;
  suggested?: string;
}) {
  return d.date || d.suggested || filenameDate(d.filename);
}
