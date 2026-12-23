import Link from "next/link";
import { DataTable, type Column } from "@/components/data-table/data-table";
import { ActiveToggleButton } from "@/components/forms/active-toggle-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format-date";
import { setUserActiveAction } from "../actions/user.actions";
import type { UserListItem } from "../user.types";

function buildColumns(currentUserId: string): Column<UserListItem>[] {
  return [
    { key: "name", header: "Nama", cell: (user) => <span className="font-medium">{user.name}</span> },
    { key: "email", header: "Email", cell: (user) => user.email },
    {
      key: "role",
      header: "Role",
      cell: (user) => <Badge variant="secondary">{user.role}</Badge>,
    },
    {
      key: "status",
      header: "Status",
      cell: (user) => (
        <Badge variant={user.isActive ? "default" : "outline"}>
          {user.isActive ? "Aktif" : "Nonaktif"}
        </Badge>
      ),
    },
    {
      key: "lastLogin",
      header: "Login terakhir",
      cell: (user) => (user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Belum pernah"),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (user) =>
        user.id === currentUserId ? (
          <span className="text-xs text-muted-foreground">Akun Anda</span>
        ) : (
          <div className="flex justify-end gap-1">
            <Link
              href={`/settings/users/${user.id}/reset-password`}
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              Reset password
            </Link>
            <ActiveToggleButton
              itemName={user.name}
              isActive={user.isActive}
              action={setUserActiveAction.bind(null, user.id)}
            />
          </div>
        ),
    },
  ];
}

export function UserTable({
  items,
  currentUserId,
}: {
  items: UserListItem[];
  currentUserId: string;
}) {
  return (
    <DataTable
      columns={buildColumns(currentUserId)}
      rows={items}
      getRowKey={(user) => user.id}
      emptyMessage="Belum ada pengguna."
    />
  );
}