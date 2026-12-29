import { ChevronLeft, ChevronRight } from "lucide-react";

type DataPaginationProps = {
  page: number;
  pageCount: number;
  pageSize: number;
  pageSizeOptions?: number[];
  itemLabel: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
};

export function DataPagination({
  page,
  pageCount,
  pageSize,
  pageSizeOptions = [50, 100],
  itemLabel,
  onPageChange,
  onPageSizeChange,
}: DataPaginationProps) {
  const safePageCount = Math.max(1, pageCount);
  const pageNumbers: (number | "ellipsis-start" | "ellipsis-end")[] = safePageCount <= 7
    ? Array.from({ length: safePageCount }, (_, index) => index + 1)
    : [
        1,
        ...(page > 3 ? (["ellipsis-start"] as const) : []),
        ...Array.from({ length: Math.min(5, safePageCount - 2) }, (_, index) => {
          const first = Math.max(2, Math.min(page - 2, safePageCount - 5));
          return first + index;
        }),
        ...(page < safePageCount - 2 ? (["ellipsis-end"] as const) : []),
        safePageCount,
      ];

  return (
    <nav aria-label={`${itemLabel} pagination`} className="flex flex-wrap items-center justify-end gap-2 text-[11px] text-[#684575]">
      <label className="mr-auto flex items-center gap-1.5">
        {itemLabel} per page
        <select aria-label={`${itemLabel} per page`} value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))} className="h-7 rounded-[5px] border border-[#ead2f0] bg-white px-2 font-semibold">
          {pageSizeOptions.map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
      </label>
      <button type="button" onClick={() => onPageChange(Math.max(1, page - 1))} disabled={page <= 1} aria-label="Go to previous page" className="grid h-7 w-7 place-items-center rounded-[5px] border border-[#ead2f0] bg-white font-semibold disabled:cursor-not-allowed disabled:opacity-45"><ChevronLeft size={15} /></button>
      {pageNumbers.map((pageNumber) => typeof pageNumber === "number" ? (
        <button key={pageNumber} type="button" onClick={() => onPageChange(pageNumber)} aria-current={page === pageNumber ? "page" : undefined} className={`grid h-7 min-w-7 place-items-center rounded-[5px] border px-2 font-semibold ${page === pageNumber ? "border-[#a21caf] bg-[#a21caf] text-white" : "border-[#ead2f0] bg-white hover:bg-[#fbf2ff]"}`}>{pageNumber}</button>
      ) : <span key={pageNumber} className="px-0.5">…</span>)}
      <button type="button" onClick={() => onPageChange(Math.min(safePageCount, page + 1))} disabled={page >= safePageCount} aria-label="Go to next page" className="grid h-7 w-7 place-items-center rounded-[5px] border border-[#ead2f0] bg-white font-semibold disabled:cursor-not-allowed disabled:opacity-45"><ChevronRight size={15} /></button>
    </nav>
  );
}
