export const MANAGED_STAFF_ROLES = ["admin", "manager", "agent", "viewer"] as const;
export const STAFF_ROLES = ["superadmin", ...MANAGED_STAFF_ROLES] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
export const roleLabels: Record<StaffRole, string> = {
  superadmin: "Super Admin",
  admin: "Administrator",
  manager: "Manager",
  agent: "Representative",
  viewer: "Read-only viewer",
};
export type Permission =
  | "read"
  | "edit"
  | "assign"
  | "delete"
  | "export"
  | "staff"
  | "reply"
  | "content";
export function can(role: StaffRole, permission: Permission) {
  if (role === "superadmin") return can("admin", permission);
  return (
    {
      admin: [
        "read",
        "edit",
        "assign",
        "delete",
        "export",
        "staff",
        "reply",
        "content",
      ],
      manager: [
        "read",
        "edit",
        "assign",
        "delete",
        "export",
        "reply",
        "content",
      ],
      agent: ["read", "edit", "reply"],
      viewer: ["read"],
    } as Record<StaffRole, string[]>
  )[role].includes(permission);
}
export function roleFromLabels(labels: string[]): StaffRole | undefined {
  return STAFF_ROLES.find((role) => labels.includes(`sbh${role}`));
}
export function canWork(role: StaffRole, userId: string, assignee?: string) {
  return (
    role === "superadmin" ||
    role === "admin" ||
    role === "manager" ||
    (role === "agent" && assignee === userId)
  );
}

export function canResetStaffPassword(actor: StaffRole, target: StaffRole) {
  return can(actor, "staff") &&
    target !== "superadmin" &&
    (target !== "admin" || actor === "superadmin");
}
