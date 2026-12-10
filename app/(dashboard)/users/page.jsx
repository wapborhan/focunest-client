import { requireAdminPageUser } from "@/lib/auth";
import { listUsers } from "@/lib/services/users";
import UsersView from "@/components/users/UsersView";

export const metadata = { title: "Users" };

export default async function UsersPage() {
  const u = await requireAdminPageUser();
  const users = await listUsers();
  return <UsersView initialUsers={users} currentUid={u.uid} />;
}
