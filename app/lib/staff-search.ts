import { roleLabels, type StaffRole } from "./permissions.ts";

export function staffMatches(member: { name: string; email: string; role: StaffRole; active: boolean }, query: string) {
  const terms = `${member.name} ${member.email} ${roleLabels[member.role]} ${member.active ? "active" : "disabled"}`;
  return terms.toLowerCase().includes(query.trim().toLowerCase());
}
