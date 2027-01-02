
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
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
  Skeleton,
} from "../../components/ui";
import { DataTable } from "../../components/DataTable";
import { ShopPageHero } from "../../components/ShopPageHero";
import reportsHero from "../../assets/reports-hero.svg";
import "./ShopReports.css";

type ReportType = "customers" | "redemptions";

export function ShopReports() {
  const [selectedReport, setSelectedReport] =
    useState<ReportType | null>(null);
  const [exporting, setExporting] = useState<"csv" | "xlsx" | null>(null);
  const exportInFlight = useRef(false);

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

  const exportReport = async (format: "csv" | "xlsx") => {
    if (!selectedReport || !query.isSuccess || rows.length === 0 || exportInFlight.current) return;

    exportInFlight.current = true;
    setExporting(format);
    try {
      await downloadExport(
        `/shop/reports/export?type=${selectedReport}&format=${format}`
      );
      toast.success(`${reportTitle} downloaded`);
    } catch (error) {
      toast.error(`Unable to download report: ${apiError(error)}`);
    } finally {
      exportInFlight.current = false;
      setExporting(null);
    }
  };

  return (
    <div className="shop-reports-page text-[#392044]">
      <ShopPageHero
        title="Reports"
        description="View customer activity, track reward redemptions and export your shop reports."
        image={reportsHero}
        imageAlt="Reports dashboard with charts and gift"
      />

      {/* REPORT SELECTION */}
      {!selectedReport && (
        <div className="shop-report-options">

          {/* CUSTOMER REPORT CARD */}
          <div className="shop-report-card">
            <div className="shop-report-card-intro">
              <div className="shop-report-icon customer-report-icon">
                <Users size={22} />
              </div>

              <div>
                <h2>
                  Customer Reports
                </h2>

                <p>
                  View customer activity and export information.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openReport("customers")}
              className="shop-report-open customer-report-open"
            >
              <span>
                <Users size={17} />
                Open customer reports
              </span>

              <Download size={17} />
            </button>
          </div>

          {/* REDEMPTION REPORT CARD */}
          <div className="shop-report-card">
            <div className="shop-report-card-intro">
              <div className="shop-report-icon redemption-report-icon">
                <Gift size={22} />
              </div>

              <div>
                <h2>
                  Redemption Reports
                </h2>

                <p>
                  Review reward redemption activity.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openReport("redemptions")}
              className="shop-report-open redemption-report-open"
            >
              <span>
                <Gift size={17} />
                Open redemption reports
              </span>

              <Download size={17} />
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
                disabled={!query.isSuccess || rows.length === 0 || exporting !== null}
                onClick={() => void exportReport("csv")}
              >
                <Download size={16} />
                {exporting === "csv" ? "Preparing..." : "CSV"}
              </Button>

              <Button
                className="!bg-gradient-to-r !from-purple-600 !to-fuchsia-600 !text-white hover:!from-purple-700 hover:!to-fuchsia-700"
                disabled={!query.isSuccess || rows.length === 0 || exporting !== null}
                onClick={() => void exportReport("xlsx")}
              >
                <FileSpreadsheet size={16} />
                {exporting === "xlsx" ? "Preparing..." : "Excel"}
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
