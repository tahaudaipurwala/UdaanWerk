import { z } from "zod";

export const CsvMemberRowSchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().email(),
  role_family: z.string().trim().min(1),
  target_company: z.string().trim().default(""),
});

export type CsvMemberRow = z.infer<typeof CsvMemberRowSchema>;

export const MAX_IMPORT_ROWS = 500;

export function canCoachExportMemberResume(generation: {
  export_permission: boolean;
}): boolean {
  return generation.export_permission === true;
}

export function enforceSeatLimit(
  currentSeats: number,
  incomingNewSeats: number,
  seatLimit: number
): { allowed: boolean; remaining: number } {
  const remaining = Math.max(0, seatLimit - currentSeats);
  return {
    allowed: currentSeats + incomingNewSeats <= seatLimit,
    remaining,
  };
}

/**
 * Parses a campus placement CSV with columns: name, email, role_family, target_company.
 * Enforces max 500 rows and deduplicates by lowercased email for idempotency.
 */
export function parseCsvImportRows(csvText: string): {
  rows: CsvMemberRow[];
  errors: string[];
} {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { rows: [], errors: ["CSV is empty."] };
  }

  const header = lines[0]!.split(",").map((h) => h.trim().toLowerCase());
  const nameIdx = header.indexOf("name");
  const emailIdx = header.indexOf("email");
  const roleIdx = header.indexOf("role_family");
  const companyIdx = header.indexOf("target_company");

  if (nameIdx === -1 || emailIdx === -1 || roleIdx === -1) {
    return {
      rows: [],
      errors: ["CSV header must include name, email, role_family, target_company."],
    };
  }

  const dataLines = lines.slice(1);
  if (dataLines.length > MAX_IMPORT_ROWS) {
    return {
      rows: [],
      errors: [`Max ${MAX_IMPORT_ROWS} rows per import (got ${dataLines.length}).`],
    };
  }

  const byEmail = new Map<string, CsvMemberRow>();
  const errors: string[] = [];

  dataLines.forEach((line, idx) => {
    const cols = line.split(",").map((c) => c.trim());
    const parsed = CsvMemberRowSchema.safeParse({
      name: cols[nameIdx] ?? "",
      email: (cols[emailIdx] ?? "").toLowerCase(),
      role_family: cols[roleIdx] ?? "",
      target_company: companyIdx !== -1 ? (cols[companyIdx] ?? "") : "",
    });
    if (!parsed.success) {
      errors.push(`Row ${idx + 2}: ${parsed.error.issues[0]?.message ?? "Invalid row"}`);
      return;
    }
    byEmail.set(parsed.data.email, parsed.data);
  });

  return { rows: Array.from(byEmail.values()), errors };
}
