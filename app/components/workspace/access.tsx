import { can, roleLabels, type StaffRole, type Permission } from "../../lib/permissions";
import { Icon } from "./icon";

export const roleDescriptions: Record<StaffRole, string> = {
  superadmin: "Full access, including password resets for other administrators.",
  admin: "Manage admissions, publish content and manage staff accounts.",
  manager: "Oversee the queues, assign work, export records and manage website content.",
  agent: "Work on assigned inquiries and claim available chats.",
  viewer: "Review records and conversations. Protected insurance details stay hidden.",
};

export function RoleSummary({ role }: { role: StaffRole }) {
  const rules: [Permission, string, string?][] = [
    ["read", "View inquiries", role === "agent" ? "Assigned to you" : "All queues"],
    ["edit", "Update inquiries and review insurance", role === "agent" ? "Assigned to you" : undefined],
    ["reply", "Reply to visitors", role === "agent" ? "Assigned or claimed chats" : undefined],
    ["assign", "Assign staff to inquiries and chats"],
    ["delete", "Move inquiries and chats to trash or restore them"],
    ["export", "Export filtered inquiries to CSV"],
    ["content", "Edit and publish pages and blog articles"],
    ["staff", "Create and manage staff accounts"],
  ];
  return (
    <div className="desk-role">
      <h3>{roleLabels[role]}</h3>
      <p>{roleDescriptions[role]}</p>
      <dl>
        {rules.map(([perm, text, detail]) => {
          const allowed = can(role, perm);
          return (
            <div key={perm}>
              <dt>{text}</dt>
              <dd className={allowed ? "is-allowed" : ""}>
                <Icon name={allowed ? "CheckCircle" : "LockKey"} />
                {allowed ? detail || "Allowed" : "Restricted"}
              </dd>
            </div>
          );
        })}
        <div>
          <dt>Reset another administrator’s password</dt>
          <dd className={role === "superadmin" ? "is-allowed" : ""}>
            <Icon name={role === "superadmin" ? "CheckCircle" : "LockKey"} />
            {role === "superadmin" ? "Allowed" : "Restricted"}
          </dd>
        </div>
      </dl>
    </div>
  );
}
