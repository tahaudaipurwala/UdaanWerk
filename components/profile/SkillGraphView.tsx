"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MILESTONE8_COPY } from "@/lib/copy/milestone8";
import type { JSONResume } from "@/lib/assembler/types";
import { computeSkillGraph } from "@/lib/pipeline/skill-graph";
import type { SourceInventory } from "@/lib/pipeline/synthesizer";
import type { RoleFamily } from "@/lib/pipeline/schemas";

const ROLE_OPTIONS: Array<{ id: RoleFamily; label: string }> = [
  { id: "backend_engineering", label: "Backend Engineering" },
  { id: "frontend_engineering", label: "Frontend Engineering" },
  { id: "fullstack_engineering", label: "Full Stack Engineering" },
  { id: "data_ml", label: "Data & ML" },
  { id: "devops_sre", label: "DevOps & SRE" },
  { id: "product_management", label: "Product Management" },
  { id: "mobile_engineering", label: "Mobile Engineering" },
  { id: "security_engineering", label: "Security Engineering" },
];

const PLAN_STORAGE_KEY = "udaanwerk_local_learning_plan";

export function SkillGraphView({
  masterProfile,
  inventory,
}: {
  masterProfile: JSONResume;
  inventory: SourceInventory;
}) {
  const [roleFamily, setRoleFamily] = useState<RoleFamily>("backend_engineering");
  const [learningPlan, setLearningPlan] = useState<string[]>([]);
  const copy = MILESTONE8_COPY.skills;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PLAN_STORAGE_KEY);
      if (saved) setLearningPlan(JSON.parse(saved));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const report = useMemo(
    () => computeSkillGraph(masterProfile, inventory, roleFamily),
    [masterProfile, inventory, roleFamily]
  );

  const addToPlan = (skillLabel: string) => {
    if (learningPlan.includes(skillLabel)) return;
    const next = [...learningPlan, skillLabel];
    setLearningPlan(next);
    try {
      localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-3">
          <label htmlFor="skill-role-select" className="text-xs font-semibold uppercase tracking-wide text-muted">
            {copy.targetRoleLabel}
          </label>
          <select
            id="skill-role-select"
            value={roleFamily}
            onChange={(e) => setRoleFamily(e.target.value as RoleFamily)}
            className="h-10 rounded-[12px] border border-border bg-surface px-3 text-sm text-ink focus:border-brand"
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <span className="text-sm font-semibold text-brand">
          {copy.coverageLabel(report.coveredCount, report.totalCount)}
        </span>
      </div>

      {/* Skill Table with sticky category header */}
      <div className="overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-card)]">
        <div className="sticky top-0 border-b border-border bg-surface-alt px-5 py-3 text-xs font-bold uppercase tracking-wide text-ink">
          {report.nodes[0]?.category ?? "Skills"}
        </div>
        <div className="divide-y divide-border">
          {report.nodes.map((node) => (
            <div key={node.skillKey} className="grid items-center gap-4 px-5 py-4 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <p className="text-sm font-semibold text-ink">{node.skillLabel}</p>
              </div>
              <div className="sm:col-span-3">
                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-alt">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${(node.strength / 5) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-muted">{node.strength}/5</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 sm:col-span-6">
                {node.evidence.length === 0 ? (
                  <span className="text-xs text-muted">{copy.emptySkillText}</span>
                ) : (
                  node.evidence.map((ev, i) => (
                    <span
                      key={i}
                      className="rounded-full border border-border bg-surface-alt px-2.5 py-0.5 text-xs text-ink"
                    >
                      {ev.label}
                    </span>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Gap Analysis */}
      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          {copy.gapHeading}
        </h2>
        {report.missingTop5.length === 0 ? (
          <p className="mt-2 text-sm text-muted">{copy.gapEmpty}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {report.missingTop5.map((m) => {
              const inPlan = learningPlan.includes(m.skillLabel);
              return (
                <li
                  key={m.skillKey}
                  className="flex items-center justify-between rounded-[12px] border border-border bg-surface-alt/50 px-4 py-2.5 text-sm"
                >
                  <span className="font-medium text-ink">{m.skillLabel}</span>
                  <Button
                    type="button"
                    variant={inPlan ? "outline" : "primary"}
                    size="sm"
                    disabled={inPlan}
                    onClick={() => addToPlan(m.skillLabel)}
                  >
                    {inPlan ? (
                      <>
                        <Check aria-hidden="true" className="h-3.5 w-3.5" />
                        {copy.addedToPlanLabel}
                      </>
                    ) : (
                      <>
                        <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                        {copy.addToPlanButton}
                      </>
                    )}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}

        {learningPlan.length > 0 && (
          <div className="mt-5 border-t border-border pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              {copy.planHeading}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {learningPlan.map((item) => (
                <span
                  key={item}
                  className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
