// An attribute is meaningful only within an exact, affirmative variant row.
// Parse labelled columns, not nearby numbers, adjacent rows or free prose.
export const MTB_ATTRIBUTES = ["vaf", "copyNumber", "classification"] as const;
type Attribute = (typeof MTB_ATTRIBUTES)[number];
type Attributes = Partial<Record<Attribute, string | null>>;

const attributeLabel =
  /[\s;,|]+(vaf|variant allele (?:frequency|fraction)|cn|copy\s*number|classification)(?:\s*[:=]\s*|\s+)/gu;
const classification =
  /^(?:(?:likely )?(?:pathogenic|benign|oncogenic)|vus|(?:variant of )?uncertain significance|致病|可能致病|良性|可能良性|意义未明)$/u;

function normalizedValue(key: Attribute, value: string): string | null {
  if (key === "classification")
    return classification.test(value) ? value : null;
  const parts = /^(\d{1,6})(?:\.(\d{1,12}))?\s*(%?)$/u.exec(value);
  if (!parts) return null;
  const integer = Number(parts[1]);
  const decimals = parts[2]?.replace(/0+$/u, "");
  const unit = parts[3] ?? "";
  // A fraction and a percent are never implicitly converted.
  if (key === "copyNumber" && unit) return null;
  const ceiling = unit ? 100 : 1;
  if (key === "vaf" && (integer > ceiling || (integer === ceiling && decimals)))
    return null;
  return String(integer) + (decimals ? "." + decimals : "") + unit;
}

export function parseAttributeColumns(text: string) {
  const columns = Array.from(text.matchAll(attributeLabel));
  const attributes: Attributes = {};
  for (const [index, match] of columns.entries()) {
    const label = match[1] ?? "";
    const key: Attribute =
      label === "classification"
        ? label
        : label.startsWith("c")
          ? "copyNumber"
          : "vaf";
    const raw = text
      .slice(match.index + match[0].length, columns[index + 1]?.index)
      .trim();
    // Repeated labels cannot be disambiguated by the model.
    attributes[key] = key in attributes ? null : normalizedValue(key, raw);
  }
  return { identity: text.slice(0, columns[0]?.index).trim(), attributes };
}

export function attributeMatches(
  key: Attribute,
  value: string,
  source: string | null | undefined,
) {
  return (
    !!source &&
    source ===
      normalizedValue(
        key,
        value.normalize("NFKC").toLowerCase().replace(/\s+/gu, " ").trim(),
      )
  );
}
