"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  auditLogApi,
  type AuditLogDto,
  type AuditLogSummaryDto,
} from "@/lib/api";
import { CloseIcon } from "./icons";

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function toIsoDateTimeParam(localVal: string): string | undefined {
  if (!localVal) return undefined;
  return localVal.length === 16 ? `${localVal}:00` : localVal;
}

function getActionBadgeStyle(action: string): string {
  const upper = action.toUpperCase();
  if (upper.startsWith("CREATE") || upper.startsWith("ASSIGN")) {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
  }
  if (upper.startsWith("DELETE") || upper.startsWith("REMOVE")) {
    return "bg-rose-50 text-rose-700 ring-1 ring-rose-200";
  }
  return "bg-amber-50 text-amber-800 ring-1 ring-amber-200";
}

function formatDiffValue(val: unknown): string {
  if (val === undefined) return "—";
  if (val === null) return "null";
  if (typeof val === "object") {
    try {
      return JSON.stringify(val);
    } catch {
      return String(val);
    }
  }
  return String(val);
}

function escapeCsvCell(val: unknown): string {
  const str = val == null ? "" : String(val);
  return `"${str.replace(/"/g, '""')}"`;
}

export function AdminAuditLogTab() {
  const [summary, setSummary] = useState<AuditLogSummaryDto | null>(null);
  const [logs, setLogs] = useState<AuditLogDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tableName, setTableName] = useState("");
  const [action, setAction] = useState("");
  const [keyword, setKeyword] = useState("");
  const [recordIdInput, setRecordIdInput] = useState("");
  const [fromInput, setFromInput] = useState("");
  const [toInput, setToInput] = useState("");

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [selectedLog, setSelectedLog] = useState<AuditLogDto | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);

  const fetchData = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setError(null);
      const parsedRecordId = recordIdInput.trim()
        ? Number.parseInt(recordIdInput.trim(), 10)
        : undefined;

      try {
        const [sumRes, listRes] = await Promise.all([
          auditLogApi.getSummary(),
          auditLogApi.list({
            tableName: tableName || undefined,
            action: action || undefined,
            keyword: keyword.trim() || undefined,
            recordId: Number.isFinite(parsedRecordId) ? parsedRecordId : undefined,
            from: toIsoDateTimeParam(fromInput),
            to: toIsoDateTimeParam(toInput),
            page: targetPage,
            size: 20,
          }),
        ]);
        setSummary(sumRes);
        setLogs(listRes.content ?? []);
        setPage(listRes.page ?? targetPage);
        setTotalPages(listRes.totalPages ?? 0);
        setTotalElements(listRes.totalElements ?? 0);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load audit logs"
        );
      } finally {
        setLoading(false);
      }
    },
    [tableName, action, keyword, recordIdInput, fromInput, toInput]
  );

  useEffect(() => {
    void fetchData(0);
  }, [fetchData]);

  const handleResetFilters = () => {
    setTableName("");
    setAction("");
    setKeyword("");
    setRecordIdInput("");
    setFromInput("");
    setToInput("");
  };

  const handleExportCsv = () => {
    if (logs.length === 0) return;
    const header = [
      "ID",
      "Timestamp",
      "Admin Name",
      "Admin Email",
      "Action",
      "Table",
      "Record ID",
      "Old Values",
      "New Values",
    ];
    const rows = logs.map((row) =>
      [
        escapeCsvCell(row.id),
        escapeCsvCell(row.createdAt),
        escapeCsvCell(row.adminName),
        escapeCsvCell(row.adminEmail ?? ""),
        escapeCsvCell(row.action),
        escapeCsvCell(row.tableName),
        escapeCsvCell(row.recordId ?? ""),
        escapeCsvCell(row.oldValues ? JSON.stringify(row.oldValues) : ""),
        escapeCsvCell(row.newValues ? JSON.stringify(row.newValues) : ""),
      ].join(",")
    );
    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `weverse-audit-logs-page-${page + 1}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const diffRows = useMemo(() => {
    if (!selectedLog) return [];
    const oldMap = selectedLog.oldValues ?? {};
    const newMap = selectedLog.newValues ?? {};
    const keys = Array.from(
      new Set([...Object.keys(oldMap), ...Object.keys(newMap)])
    );
    return keys.map((key) => {
      const oldVal = Object.prototype.hasOwnProperty.call(oldMap, key)
        ? oldMap[key]
        : undefined;
      const newVal = Object.prototype.hasOwnProperty.call(newMap, key)
        ? newMap[key]
        : undefined;
      const changed = JSON.stringify(oldVal) !== JSON.stringify(newVal);
      return { key, oldVal, newVal, changed };
    });
  }, [selectedLog]);

  return (
    <div className="space-y-[20px]">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-3 gap-[14px] max-[760px]:grid-cols-1">
        <div className="rounded-[16px] border border-black/[0.06] bg-white p-[18px] shadow-sm">
          <span className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#7a8499]">
            Total Audit Events
          </span>
          <strong className="mt-[6px] block text-[26px] font-extrabold text-[#111b2e]">
            {summary?.totalLogs ?? 0}
          </strong>
        </div>

        <div className="rounded-[16px] border border-black/[0.06] bg-white p-[18px] shadow-sm">
          <span className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#7a8499]">
            Actions (Last 24 Hours)
          </span>
          <strong className="mt-[6px] block text-[26px] font-extrabold text-[#00a8b3]">
            {summary?.last24hCount ?? 0}
          </strong>
        </div>

        <div className="rounded-[16px] border border-black/[0.06] bg-white p-[18px] shadow-sm">
          <span className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#7a8499]">
            Tracked Tables
          </span>
          <strong className="mt-[6px] block text-[26px] font-extrabold text-[#111b2e]">
            {summary?.distinctTableCount ?? 0}
          </strong>
        </div>
      </div>

      {/* Filters & Controls */}
      <section className="rounded-[18px] border border-black/[0.06] bg-white p-[20px] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-[12px]">
          <div>
            <h2 className="m-0 text-[18px] font-extrabold text-[#111b2e]">
              Admin Audit Trail
            </h2>
            <p className="mb-0 mt-[2px] text-[12px] text-[#6e7787]">
              Immutable record of administrative changes across communities, users, posts, events, and streams.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-[8px]">
            <button
              type="button"
              onClick={handleResetFilters}
              className="rounded-full border border-black/10 bg-white px-[14px] py-[7px] text-[12px] font-bold text-[#444444] hover:bg-[#f4f6fa]"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={() => void fetchData(page)}
              className="rounded-full bg-[#121c2e] px-[14px] py-[7px] text-[12px] font-bold text-white hover:bg-[#1e2d48]"
            >
              ↻ Refresh
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={logs.length === 0}
              className="rounded-full bg-[#dffafb] px-[14px] py-[7px] text-[12px] font-bold text-[#008b94] hover:bg-[#c8f5f7] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Export CSV
            </button>
          </div>
        </div>

        <div className="mt-[16px] grid grid-cols-6 gap-[10px] max-[1100px]:grid-cols-3 max-[640px]:grid-cols-1">
          <select
            aria-label="Filter by table"
            value={tableName}
            onChange={(e) => setTableName(e.target.value)}
            className="h-[38px] rounded-[10px] border border-black/10 bg-[#fafbfd] px-[10px] text-[13px] font-medium text-black"
          >
            <option value="">All Tables</option>
            {(summary?.availableTables ?? []).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by action"
            value={action}
            onChange={(e) => setAction(e.target.value)}
            className="h-[38px] rounded-[10px] border border-black/10 bg-[#fafbfd] px-[10px] text-[13px] font-medium text-black"
          >
            <option value="">All Actions</option>
            {(summary?.availableActions ?? []).map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search admin or action..."
            className="h-[38px] rounded-[10px] border border-black/10 bg-[#fafbfd] px-[12px] text-[13px] text-black placeholder:text-[#999999]"
          />

          <input
            type="number"
            min={1}
            value={recordIdInput}
            onChange={(e) => setRecordIdInput(e.target.value)}
            placeholder="Record ID"
            className="h-[38px] rounded-[10px] border border-black/10 bg-[#fafbfd] px-[12px] text-[13px] text-black placeholder:text-[#999999]"
          />

          <input
            type="datetime-local"
            aria-label="From date"
            value={fromInput}
            onChange={(e) => setFromInput(e.target.value)}
            className="h-[38px] rounded-[10px] border border-black/10 bg-[#fafbfd] px-[10px] text-[12px] text-black"
          />

          <input
            type="datetime-local"
            aria-label="To date"
            value={toInput}
            onChange={(e) => setToInput(e.target.value)}
            className="h-[38px] rounded-[10px] border border-black/10 bg-[#fafbfd] px-[10px] text-[12px] text-black"
          />
        </div>

        {error && (
          <div className="mt-[14px] rounded-[10px] bg-rose-50 px-[14px] py-[10px] text-[13px] font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="mt-[16px] overflow-x-auto rounded-[12px] border border-black/[0.06]">
          <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-black/[0.06] bg-[#f7f9fc] text-[11px] font-extrabold uppercase tracking-[0.04em] text-[#667085]">
                <th className="px-[14px] py-[10px]">Timestamp</th>
                <th className="px-[14px] py-[10px]">Admin</th>
                <th className="px-[14px] py-[10px]">Action</th>
                <th className="px-[14px] py-[10px]">Target</th>
                <th className="px-[14px] py-[10px]">Changes</th>
                <th className="px-[14px] py-[10px] text-right">Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-[14px] py-[36px] text-center text-[#888888]"
                  >
                    Loading audit log entries...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-[14px] py-[36px] text-center text-[#888888]"
                  >
                    No audit log entries match the current filters.
                  </td>
                </tr>
              ) : (
                logs.map((row) => {
                  const keyCount = new Set([
                    ...Object.keys(row.oldValues ?? {}),
                    ...Object.keys(row.newValues ?? {}),
                  ]).size;

                  return (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-[#fafcfe]"
                    >
                      <td className="whitespace-nowrap px-[14px] py-[12px] text-[12px] text-[#555555]">
                        {formatDateTime(row.createdAt)}
                      </td>
                      <td className="px-[14px] py-[12px]">
                        <div className="flex items-center gap-[8px]">
                          {row.adminAvatar ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={row.adminAvatar}
                              alt={row.adminName}
                              className="h-[26px] w-[26px] rounded-full object-cover"
                            />
                          ) : (
                            <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-[#121c2e] text-[11px] font-extrabold text-[#00cbd5]">
                              {(row.adminName || "A").charAt(0).toUpperCase()}
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="truncate font-bold text-[#111b2e]">
                              {row.adminName}
                            </div>
                            {row.adminEmail && (
                              <div className="truncate text-[11px] text-[#7a8499]">
                                {row.adminEmail}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-[14px] py-[12px]">
                        <span
                          className={`inline-block rounded-full px-[10px] py-[3px] text-[11px] font-extrabold ${getActionBadgeStyle(
                            row.action
                          )}`}
                        >
                          {row.action}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-[14px] py-[12px] font-mono text-[12px] text-[#222222]">
                        {row.tableName}
                        {row.recordId != null ? ` #${row.recordId}` : ""}
                      </td>
                      <td className="px-[14px] py-[12px] text-[12px] text-[#5c6678]">
                        {keyCount > 0 ? `${keyCount} tracked fields` : "—"}
                      </td>
                      <td className="px-[14px] py-[12px] text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedLog(row);
                            setShowRawJson(false);
                          }}
                          className="rounded-full bg-[#f0f4f9] px-[12px] py-[5px] text-[12px] font-bold text-[#111b2e] hover:bg-[#dffafb] hover:text-[#008b94]"
                        >
                          Inspect Diff
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-[14px] flex flex-wrap items-center justify-between gap-[10px] text-[12px] text-[#667085]">
          <span>
            Showing page {totalPages === 0 ? 0 : page + 1} of {totalPages} (
            {totalElements} total records)
          </span>
          <div className="flex items-center gap-[8px]">
            <button
              type="button"
              disabled={page <= 0 || loading}
              onClick={() => void fetchData(page - 1)}
              className="rounded-full border border-black/10 bg-white px-[14px] py-[6px] font-bold text-[#222222] hover:bg-[#f4f6fa] disabled:cursor-not-allowed disabled:opacity-45"
            >
              ← Previous
            </button>
            <button
              type="button"
              disabled={page + 1 >= totalPages || loading}
              onClick={() => void fetchData(page + 1)}
              className="rounded-full border border-black/10 bg-white px-[14px] py-[6px] font-bold text-[#222222] hover:bg-[#f4f6fa] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Next →
            </button>
          </div>
        </div>
      </section>

      {/* Diff Inspector Modal */}
      {selectedLog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Audit Log Diff Inspector"
          className="fixed inset-0 z-[190] flex items-center justify-center bg-black/50 px-[16px]"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="max-h-[86vh] w-full max-w-[740px] overflow-hidden rounded-[20px] bg-white shadow-[0_24px_64px_rgba(0,0,0,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-black/[0.06] bg-[#121c2e] px-[22px] py-[16px] text-white">
              <div>
                <div className="flex items-center gap-[8px]">
                  <strong className="text-[16px] font-extrabold">
                    Audit Entry #{selectedLog.id}
                  </strong>
                  <span className="rounded-full bg-white/15 px-[10px] py-[2px] text-[11px] font-bold text-[#00cbd5]">
                    {selectedLog.action}
                  </span>
                </div>
                <p className="mb-0 mt-[4px] text-[12px] text-white/75">
                  {selectedLog.tableName}
                  {selectedLog.recordId != null
                    ? ` #${selectedLog.recordId}`
                    : ""}{" "}
                  · By {selectedLog.adminName} ·{" "}
                  {formatDateTime(selectedLog.createdAt)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                aria-label="Close diff modal"
                className="flex h-[32px] w-[32px] items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <CloseIcon className="h-[18px] w-[18px]" />
              </button>
            </div>

            <div className="max-h-[calc(86vh-82px)] overflow-y-auto p-[22px]">
              <div className="mb-[14px] flex items-center justify-between">
                <span className="text-[13px] font-bold text-[#333333]">
                  Field-level State Comparison
                </span>
                <button
                  type="button"
                  onClick={() => setShowRawJson((prev) => !prev)}
                  className="rounded-full border border-black/15 px-[12px] py-[5px] text-[12px] font-bold text-[#333333] hover:bg-[#f4f6fa]"
                >
                  {showRawJson ? "View Diff Table" : "View Raw JSON"}
                </button>
              </div>

              {showRawJson ? (
                <div className="grid grid-cols-2 gap-[12px] max-[640px]:grid-cols-1">
                  <div className="rounded-[12px] border border-rose-200 bg-rose-50/40 p-[12px]">
                    <strong className="block text-[12px] font-extrabold text-rose-700">
                      Previous Values
                    </strong>
                    <pre className="mt-[8px] overflow-x-auto text-[11px] leading-[16px] text-[#222222]">
                      {JSON.stringify(selectedLog.oldValues ?? null, null, 2)}
                    </pre>
                  </div>
                  <div className="rounded-[12px] border border-emerald-200 bg-emerald-50/40 p-[12px]">
                    <strong className="block text-[12px] font-extrabold text-emerald-700">
                      New Values
                    </strong>
                    <pre className="mt-[8px] overflow-x-auto text-[11px] leading-[16px] text-[#222222]">
                      {JSON.stringify(selectedLog.newValues ?? null, null, 2)}
                    </pre>
                  </div>
                </div>
              ) : diffRows.length === 0 ? (
                <div className="rounded-[12px] bg-[#f7f8fa] p-[24px] text-center text-[13px] text-[#777777]">
                  No snapshot payload recorded for this action.
                </div>
              ) : (
                <div className="overflow-hidden rounded-[12px] border border-black/[0.08]">
                  <table className="w-full border-collapse text-left text-[12px]">
                    <thead>
                      <tr className="border-b border-black/[0.06] bg-[#f7f9fc] text-[11px] font-extrabold uppercase text-[#667085]">
                        <th className="px-[12px] py-[9px]">Field</th>
                        <th className="px-[12px] py-[9px]">Previous Value</th>
                        <th className="px-[12px] py-[9px]">New Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.05]">
                      {diffRows.map((d) => (
                        <tr
                          key={d.key}
                          className={d.changed ? "bg-[#fffdf6]" : "bg-white"}
                        >
                          <td className="px-[12px] py-[9px] font-mono font-bold text-[#111b2e]">
                            {d.key}
                            {d.changed && (
                              <span className="ml-[6px] rounded bg-amber-100 px-[5px] py-[1px] text-[10px] font-extrabold text-amber-800">
                                CHANGED
                              </span>
                            )}
                          </td>
                          <td className="break-all bg-rose-50/45 px-[12px] py-[9px] font-mono text-rose-800">
                            {formatDiffValue(d.oldVal)}
                          </td>
                          <td className="break-all bg-emerald-50/45 px-[12px] py-[9px] font-mono text-emerald-800">
                            {formatDiffValue(d.newVal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
