import { UserRound } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { PageHeader } from "../../components/ui";

export function AdminProfile() {
  const { user } = useAuth();
  const details = [
    ["Name", user?.name || "—"],
    ["Email", user?.email || "—"],
    ["Mobile", user?.mobile || "—"],
    ["Role", "Super Admin"],
    ["Account status", user?.status || "—"],
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Profile" subtitle="Your platform administrator account details." />
      <section className="max-w-2xl rounded-2xl border border-purple-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3 border-b border-purple-100 pb-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
            <UserRound size={22} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-[#351044]">Account information</h2>
            <p className="text-sm text-slate-500">Signed-in Super Admin</p>
          </div>
        </div>
        <dl className="divide-y divide-purple-50">
          {details.map(([label, value]) => (
            <div key={label} className="grid gap-1 py-3 sm:grid-cols-[150px_1fr] sm:gap-4">
              <dt className="text-sm text-slate-500">{label}</dt>
              <dd className="break-words text-sm font-medium capitalize text-[#351044]">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
