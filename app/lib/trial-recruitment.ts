export function trialRecruitment(status?: string | null) {
  const key = status
    ?.replace(/[_,-]+/gu, " ")
    .trim()
    .replace(/\s+/gu, " ")
    .toLowerCase();
  switch (key) {
    case "recruiting":
      return "open";
    case "not yet recruiting":
      return "planned";
    case "enrolling by invitation":
      return "invitation";
    case "active not recruiting":
    case "terminated":
    case "suspended":
    case "completed":
    case "withdrawn":
    case "no longer available":
      return "closed";
    default:
      return "unknown";
  }
}
