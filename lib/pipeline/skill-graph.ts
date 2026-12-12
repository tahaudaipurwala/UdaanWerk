import skillsKb from "@/lib/knowledge/skills.v1.json";
import type { JSONResume } from "@/lib/assembler/types";
import type { RoleFamily } from "./schemas";
import type { SourceInventory } from "./synthesizer";

export interface SkillEvidenceItem {
  sourceId: string;
  kind: "repo" | "credential" | "achievement" | "manual";
  label: string;
  verified: boolean;
}

export interface SkillNode {
  skillKey: string;
  skillLabel: string;
  category: string;
  strength: number; // 0..5 (0 = no evidence yet)
  evidence: SkillEvidenceItem[];
}

export interface SkillGapReport {
  targetRoleFamily: RoleFamily;
  coveredCount: number;
  totalCount: number;
  missingTop5: Array<{ skillKey: string; skillLabel: string; category: string }>;
  nodes: SkillNode[];
}

export function canonicalizeSkill(raw: string): string {
  const key = raw.trim().toLowerCase();
  const aliases = skillsKb.aliases as Record<string, string>;
  return aliases[key] ?? key;
}

/**
 * Deterministically computes per-skill evidence from GitHub repos, credentials,
 * and achievements. Never invents evidence.
 */
export function computeSkillGraph(
  masterProfile: JSONResume,
  inventory: SourceInventory,
  targetRoleFamily: RoleFamily
): SkillGapReport {
  const taxonomy = skillsKb.taxonomies[targetRoleFamily];
  const githubId = inventory.sourceIdsByKind.github ?? "master:projects";

  const nodes: SkillNode[] = taxonomy.skills.map((skill) => {
    const evidence: SkillEvidenceItem[] = [];

    for (const p of masterProfile.projects) {
      const hay = `${p.name} ${p.description} ${p.keywords.map(canonicalizeSkill).join(" ")}`.toLowerCase();
      if (hay.includes(skill.key)) {
        evidence.push({
          sourceId: githubId,
          kind: "repo",
          label: `GitHub: ${p.name}`,
          verified: true,
        });
      }
    }

    masterProfile.certificates.forEach((c, idx) => {
      const hay = `${c.name} ${c.issuer}`.toLowerCase();
      if (hay.includes(skill.key)) {
        evidence.push({
          sourceId: inventory.credentialIds[idx] ?? `cred-${idx}`,
          kind: "credential",
          label: `Credential: ${c.name}`,
          verified: true,
        });
      }
    });

    masterProfile.awards.forEach((a, idx) => {
      const hay = `${a.title} ${a.summary}`.toLowerCase();
      if (hay.includes(skill.key)) {
        evidence.push({
          sourceId: inventory.achievementIds[idx] ?? `ach-${idx}`,
          kind: "achievement",
          label: `Achievement: ${a.title}`,
          verified: true,
        });
      }
    });

    const strength = Math.min(5, evidence.length);
    return {
      skillKey: skill.key,
      skillLabel: skill.label,
      category: taxonomy.category,
      strength,
      evidence,
    };
  });

  const missingTop5 = nodes
    .filter((n) => n.strength === 0)
    .slice(0, 5)
    .map((n) => ({
      skillKey: n.skillKey,
      skillLabel: n.skillLabel,
      category: n.category,
    }));

  return {
    targetRoleFamily,
    coveredCount: nodes.filter((n) => n.strength > 0).length,
    totalCount: nodes.length,
    missingTop5,
    nodes,
  };
}
