import { requirePageUser } from "@/lib/auth";
import { flat } from "@/lib/search-params";
import { listAccounts } from "@/lib/services/accounts";
import AccountsView from "@/components/cash/AccountsView";
export const metadata = { title: "Accounts" };
export default async function Page({ searchParams }) {
  const user = await requirePageUser(); const { type } = flat(await searchParams);
  const accounts = await listAccounts(user.uid);
  return <AccountsView accounts={accounts} initialType={["all", "cash", "bank", "mobile"].includes(type) ? type : "all"} />;
}
