
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Users,
  Gift,
  Download,
  ArrowLeft,
  FileSpreadsheet,
} from "lucide-react";

import { api, apiError, downloadExport } from "../../services/api";
import {
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
} from "../../components/ui";
import { DataTable } from "../../components/DataTable";

type ReportType = "customers" | "redemptions";

export function ShopReports() {
  const [selectedReport, setSelectedReport] =
    useState<ReportType | null>(null);

  const query = useQuery({
    queryKey: ["shop-reports", selectedReport],
    enabled: selectedReport !== null,
    queryFn: async () =>
      (
        await api.get("/shop/reports", {
          params: { type: selectedReport },
        })
      ).data.data,
  });

  const rows: Record<string, unknown>[] =
    query.data?.rows ?? [];

  const columns = rows[0] ? Object.keys(rows[0]) : [];

  const reportTitle =
    selectedReport === "customers"
      ? "Customer Reports"
      : "Redemption Reports";

  const openReport = (type: ReportType) => {
    setSelectedReport(type);
  };

  const exportReport = (format: "csv" | "xlsx") => {
    if (!selectedReport) return;

    downloadExport(
      `/shop/reports/export?type=${selectedReport}&format=${format}`,
      `${selectedReport}.${format}`
    );
  };

  return (
    <div className="space-y-6 text-[#392044]">

      <PageHeader
        title="Reports"
        subtitle="View customer activity, track reward redemptions and export your shop reports."
      />

      {/* REPORT SELECTION */}
      {!selectedReport && (
        <div className="grid gap-5 lg:grid-cols-2">

          {/* CUSTOMER REPORT CARD */}
          <div className="rounded-2xl border border-[#f0e1f3] bg-white p-5 shadow-[0_8px_24px_rgba(120,70,140,0.06)] transition hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(120,70,140,0.10)]">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f4e5fb] text-[#8735a2]">
                <Users size={24} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-[#392044]">
                  Customer Reports
                </h2>

                <p className="mt-1 text-sm text-[#927d99]">
                  View customer activity and export information.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openReport("customers")}
              className="mt-5 flex w-full items-center justify-between rounded-xl border border-[#eadced] bg-[#fdf9fe] px-4 py-4 text-left text-sm font-semibold text-[#79518a] transition hover:border-[#c88cdb] hover:bg-[#f8edfb]"
            >
              <span className="flex items-center gap-3">
                <Users size={19} />
                Open customer reports
              </span>

              <Download size={18} />
            </button>
          </div>

          {/* REDEMPTION REPORT CARD */}
          <div className="rounded-2xl border border-[#f0e1f3] bg-white p-5 shadow-[0_8px_24px_rgba(120,70,140,0.06)] transition hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(120,70,140,0.10)]">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#fce8f2] text-[#c13d91]">
                <Gift size={24} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-[#392044]">
                  Redemption Reports
                </h2>

                <p className="mt-1 text-sm text-[#927d99]">
                  Review reward redemption activity.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openReport("redemptions")}
              className="mt-5 flex w-full items-center justify-between rounded-xl border border-[#eadced] bg-[#fdf9fe] px-4 py-4 text-left text-sm font-semibold text-[#79518a] transition hover:border-[#c88cdb] hover:bg-[#f8edfb]"
            >
              <span className="flex items-center gap-3">
                <Gift size={19} />
                Open redemption reports
              </span>

              <Download size={18} />
            </button>
          </div>
        </div>
      )}

      {/* SELECTED REPORT */}
      {selectedReport && (
        <div className="space-y-5">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#89529a] transition hover:text-[#6d2585]"
              >
                <ArrowLeft size={17} />
                Back to Reports
              </button>

              <h2 className="text-xl font-bold text-[#392044]">
                {reportTitle}
              </h2>

              <p className="mt-1 text-sm text-[#927d99]">
                View and export your shop's report data.
              </p>
            </div>

            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => exportReport("csv")}
              >
                <Download size={16} />
                CSV
              </Button>

              <Button
                className="!bg-gradient-to-r !from-purple-600 !to-fuchsia-600 !text-white hover:!from-purple-700 hover:!to-fuchsia-700"
                onClick={() => exportReport("xlsx")}
              >
                <FileSpreadsheet size={16} />
                Excel
              </Button>
            </div>
          </div>

          {query.isLoading ? (
            <Skeleton className="h-48" />
          ) : query.isError ? (
            <ErrorState message={apiError(query.error)} />
          ) : rows.length > 0 ? (
            <div className="rounded-2xl border border-[#f0e1f3] bg-white p-4 shadow-sm">
              <DataTable
                columns={columns}
                rows={rows.map((row) =>
                  columns.map((column) =>
                    String(row[column] ?? "")
                  )
                )}
              />
            </div>
          ) : (
            <EmptyState
              title="No report rows"
              body="Reports will appear here as loyalty activity is recorded."
            />
          )}
        </div>
      )}
    </div>
  );
}
