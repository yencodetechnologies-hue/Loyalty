import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Check, Filter, Phone, Users, X } from "lucide-react";
import { toast } from "sonner";

import customerHero from "../../assets/admincustomer.png";
import { ShopManagementPage, type ShopPageRow } from "../../components/ShopManagementPage";
import { ViewActionButton } from "../../components/ViewActionButton";
import { api, apiError } from "../../services/api";

type ShopCustomer = {
  _id: string;
  name: string;
  mobile: string;
  email?: string;
  status: "active" | "inactive";
  accountStatus: string;
  canActivate: boolean;
};
type CustomerStatus = "all" | "active" | "inactive";

export function ShopCustomers() {
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CustomerStatus>("all");
  const [selectedCustomer, setSelectedCustomer] = useState<ShopCustomer | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const query = useQuery({
    queryKey: ["shop-customers", { search, status, page, limit: pageSize }],
    queryFn: async () => (await api.get("/shop/customers", {
      params: { search, status: status === "all" ? undefined : status, page, limit: pageSize },
    })).data.data,
  });

  const customers: ShopCustomer[] = query.data?.items ?? [];
  const summary = query.data?.summary;
  const stats = [
    { label: "Total Customers", value: query.isLoading || query.isError ? "–" : summary?.total ?? 0, icon: Users, tone: "purple" as const, onClick: () => { setStatus("all"); setPage(1); } },
    { label: "Active Customers", value: query.isLoading || query.isError ? "–" : summary?.active ?? 0, icon: Check, tone: "green" as const, onClick: () => { setStatus("active"); setPage(1); } },
    { label: "Inactive Customers", value: query.isLoading || query.isError ? "–" : summary?.inactive ?? 0, icon: X, tone: "pink" as const, onClick: () => { setStatus("inactive"); setPage(1); } },
  ];
  const rows: ShopPageRow[] = customers.map((customer) => {
    const active = customer.status?.toLowerCase() === "active";
    return {
      key: customer._id,
      cells: [
        <span className="inline-flex items-center gap-2"><i className="grid h-7 w-7 place-items-center rounded-md bg-[#f3dafa] text-[10px] font-bold not-italic text-[#921bad]">{customer.name.slice(0, 1).toUpperCase()}</i><b className="text-[11px]">{customer.name}</b></span>,
        <span className="text-[11px]">{customer.mobile}</span>,
        <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[9px] font-semibold ${active ? "bg-[#e1f5e7] text-[#258148]" : "bg-[#efedf2] text-[#746b7c]"}`}><i className={`h-1.5 w-1.5 rounded-full ${active ? "bg-[#35a853]" : "bg-[#93899c]"}`} />{active ? "Active" : "Inactive"}</span>,
        <ViewActionButton label={`${customer.name}'s details`} onClick={() => setSelectedCustomer(customer)} />,
      ],
    };
  });

  async function toggleCustomerStatus() {
    if (!selectedCustomer || updatingStatus) return;
    const nextStatus = selectedCustomer.status === "active" ? "inactive" : "active";
    try {
      setUpdatingStatus(true);
      const response = await api.put(`/shop/customers/${selectedCustomer._id}/status`, { status: nextStatus });
      setSelectedCustomer((current) => current?._id === selectedCustomer._id
        ? { ...current, ...response.data.data }
        : current);
      await client.invalidateQueries({ queryKey: ["shop-customers"] });
      toast.success(nextStatus === "active" ? "Customer reactivated at this shop." : "Customer deactivated at this shop.");
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setUpdatingStatus(false);
    }
  }

  return <ShopManagementPage
    title="Customers"
    description="Customers who have earned progress at this shop."
    heroImage={customerHero}
    heroAlt="Customer loyalty profile"
    stats={stats}
    search={search}
    searchPlaceholder="Search customers by name or mobile..."
    onSearchChange={(value) => { setSearch(value); setPage(1); }}
    filters={<label><Filter size={14} /><select aria-label="Filter customers by status" value={status} onChange={(event) => { setStatus(event.target.value as CustomerStatus); setPage(1); }}><option value="all">All Status</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>}
    columns={[{ label: "Name", icon: Users }, { label: "Mobile", icon: Phone }, { label: "Status", icon: Activity }, { label: "Actions", align: "right" }]}
    rows={rows}
    loading={query.isLoading}
    loadingLabel="customers"
    error={query.isError}
    emptyTitle={search || status !== "all" ? "No matching customers" : "No customers yet"}
    emptyDescription={search || status !== "all" ? "Try another search term or status filter." : "Customers appear after their first stamp at this shop."}
    page={page}
    pageCount={query.data?.pages ?? 1}
    pageSize={pageSize}
    itemLabel="Customers"
    onPageChange={setPage}
    onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
  >
    {selectedCustomer && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#30103f]/35 p-4" onClick={() => setSelectedCustomer(null)}>
      <section role="dialog" aria-modal="true" aria-labelledby="customer-details-title" className="w-full max-w-sm rounded-lg border border-[#eedaf7] bg-white p-4 shadow-xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between"><div><p className="text-[9px] font-bold uppercase tracking-wide text-[#a21caf]">Shop customer</p><h2 id="customer-details-title" className="mt-1 text-base font-bold text-[#321044]">{selectedCustomer.name}</h2></div><button type="button" aria-label="Close customer details" onClick={() => setSelectedCustomer(null)} className="grid h-7 w-7 place-items-center rounded-md text-[#684575] hover:bg-[#f7eafa]"><X size={16} /></button></div>
        <div className="mt-3 space-y-2 rounded-lg bg-[#fbf5fd] p-3 text-xs"><p><span className="font-semibold text-[#684575]">Mobile:</span> {selectedCustomer.mobile}</p>{selectedCustomer.email && <p><span className="font-semibold text-[#684575]">Email:</span> {selectedCustomer.email}</p>}<p><span className="font-semibold text-[#684575]">Shop status:</span> {selectedCustomer.status}</p>{selectedCustomer.accountStatus !== "active" && <p className="text-amber-800">This customer account is inactive. Contact an administrator to reactivate it.</p>}</div>
        <button type="button" disabled={updatingStatus || (selectedCustomer.status === "inactive" && !selectedCustomer.canActivate)} onClick={() => void toggleCustomerStatus()} className="mt-3 h-8 w-full rounded-md border border-[#edc9f5] text-[10px] font-semibold text-[#8a1aa6] hover:bg-[#fcf2ff] disabled:cursor-not-allowed disabled:opacity-50">
          {updatingStatus ? "Updating status..." : selectedCustomer.status === "active" ? "Deactivate at this shop" : selectedCustomer.canActivate ? "Reactivate at this shop" : "Account inactive"}
        </button>
      </section>
    </div>}
  </ShopManagementPage>;
}
