export function athleteLabel(
  givenName: string | null,
  familyName: string | null,
): string {
  const label = [givenName, familyName].filter(Boolean).join(" ").trim();
  return label.length > 0 ? label : "Unnamed athlete";
}
