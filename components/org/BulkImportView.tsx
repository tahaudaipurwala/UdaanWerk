"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { MILESTONE9_COPY } from "@/lib/copy/milestone9";
import { parseCsvImportRows, type CsvMemberRow } from "@/lib/platform/org";
import { commitBulkCsvImport } from "@/app/(org)/org/actions";

export function BulkImportView({ orgId }: { orgId: string }) {
  const copy = MILESTONE9_COPY.bulkImport;
  const [csvText, setCsvText] = useState(
    "name,email,role_family,target_company\n"
  );
  const [previewRows, setPreviewRows] = useState<CsvMemberRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [committedCount, setCommittedCount] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleDryRun = () => {
    setCommittedCount(null);
    const parsed = parseCsvImportRows(csvText);
    setPreviewRows(parsed.rows);
    setErrors(parsed.errors);
  };

  const handleCommit = () => {
    startTransition(async () => {
      const res = await commitBulkCsvImport({ orgId, csvText });
      if (res.success) {
        setCommittedCount(res.importedCount ?? 0);
        setErrors(res.errors ?? []);
      } else {
        setErrors(res.errors ?? ["Import failed."]);
      }
    });
  };

  return (
    <div className="space-y-6">
      <textarea
        rows={8}
        value={csvText}
        onChange={(e) => setCsvText(e.target.value)}
        aria-label="CSV input"
        className="w-full rounded-[12px] border border-border bg-surface p-3.5 font-mono text-xs text-ink focus:border-brand"
      />

      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="outline" size="md" onClick={handleDryRun}>
          {copy.dryRunButton}
        </Button>
        <Button
          type="button"
          variant="primary"
          size="md"
          disabled={isPending || previewRows.length === 0}
          onClick={handleCommit}
        >
          {copy.commitButton}
        </Button>
      </div>

      {errors.length > 0 && (
        <ul role="alert" className="rounded-[12px] border border-red-200 bg-red-50 p-4 text-xs text-red-800 space-y-1">
          {errors.map((err, i) => (
            <li key={i}>{err}</li>
          ))}
        </ul>
      )}

      {committedCount !== null && (
        <p role="status" className="text-sm font-semibold text-emerald-700">
          {copy.committedLabel(committedCount)}
        </p>
      )}

      {previewRows.length > 0 && (
        <div className="overflow-x-auto rounded-[16px] border border-border bg-surface shadow-[var(--shadow-card)]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-alt/60 uppercase text-muted">
              <tr>
                <th className="px-4 py-2.5">Name</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Role Family</th>
                <th className="px-4 py-2.5">Target Company</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {previewRows.slice(0, 50).map((r) => (
                <tr key={r.email}>
                  <td className="px-4 py-2 font-medium text-ink">{r.name}</td>
                  <td className="px-4 py-2 text-muted">{r.email}</td>
                  <td className="px-4 py-2 text-ink">{r.role_family}</td>
                  <td className="px-4 py-2 text-muted">{r.target_company || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
