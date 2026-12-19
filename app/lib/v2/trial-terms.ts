export const conditions = {
  breast: "Breast Cancer",
  lung: "Lung Cancer",
  colon: "Colorectal Cancer",
  pancreas: "Pancreatic Cancer",
  prostate: "Prostate Cancer",
  ovarian: "Ovarian Cancer",
  gastric: "Gastric Cancer",
  liver: "Liver Cancer",
  melanoma: "Melanoma",
  lymphoma: "Lymphoma",
  leukemia: "Leukemia",
};
export const markers = [
  "HER2",
  "EGFR",
  "ALK",
  "PD-L1",
  "KRAS",
  "BRCA1",
  "BRCA2",
  "BRAF",
  "MSI",
] as const;
export const locations = [
  "",
  "United States",
  "Canada",
  "United Kingdom",
  "China",
  "Singapore",
  "Australia",
  "Egypt",
  "Saudi Arabia",
  "New York",
  "Boston",
  "Beijing",
  "Shanghai",
  "London",
  "Toronto",
  "Riyadh",
] as const;
export type Terms = {
  condition: keyof typeof conditions;
  markers: (typeof markers)[number][];
  location: (typeof locations)[number];
  recruiting: boolean;
};
export function registryTerms(q: Terms) {
  return {
    "query.cond": conditions[q.condition],
    "query.term": q.markers.join(" AND ") || undefined,
    "query.loc": q.location || undefined,
    "filter.overallStatus": q.recruiting ? "RECRUITING" : undefined,
  };
}
