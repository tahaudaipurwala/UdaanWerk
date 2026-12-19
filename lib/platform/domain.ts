import { resolveCname } from "node:dns/promises";

export interface DomainVerificationResult {
  domain: string;
  verified: boolean;
  records: string[];
  reason?: string;
}

export async function verifyCustomDomainCname(
  domain: string,
  expectedTarget = "cname.udaanwerk.com",
  lookupFn: (hostname: string) => Promise<string[]> = resolveCname
): Promise<DomainVerificationResult> {
  const cleanDomain = domain.trim().toLowerCase();
  if (!cleanDomain || !cleanDomain.includes(".")) {
    return {
      domain: cleanDomain,
      verified: false,
      records: [],
      reason: "Invalid domain format.",
    };
  }

  try {
    const records = await lookupFn(cleanDomain);
    const normalizedExpected = expectedTarget.toLowerCase().replace(/\.$/, "");
    const matched = records.some(
      (r) => r.toLowerCase().replace(/\.$/, "") === normalizedExpected
    );
    return {
      domain: cleanDomain,
      verified: matched,
      records,
      reason: matched
        ? undefined
        : `Expected CNAME pointing to ${expectedTarget}.`,
    };
  } catch (err) {
    return {
      domain: cleanDomain,
      verified: false,
      records: [],
      reason: err instanceof Error ? err.message : "DNS lookup failed.",
    };
  }
}
