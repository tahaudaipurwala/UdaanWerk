import { z } from "zod";
import { AuditReportSchema, DraftResumeSchema } from "@/lib/pipeline/schemas";

export const OLLAMA_DEFAULT_ENDPOINT = "http://localhost:11434";
export const OLLAMA_RECOMMENDED_MODELS = ["llama3.1:8b", "qwen2.5:7b"] as const;

export const LocalGenerationSubmitSchema = z.object({
  templateId: z.string().min(1),
  regionMode: z.enum(["us_uk", "india_corporate", "india_campus", "eu"]),
  model: z.string().min(1),
  draft: DraftResumeSchema,
  audit: AuditReportSchema,
});

/**
 * Browser-side call to the user's local Ollama daemon.
 * Never touches UdaanWerk servers with prompt text or resume inputs.
 */
export async function callLocalOllama(input: {
  endpoint: string;
  model: string;
  prompt: string;
}): Promise<{ response: string }> {
  const baseUrl = (input.endpoint || OLLAMA_DEFAULT_ENDPOINT).replace(/\/$/, "");
  const res = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: input.model,
      prompt: input.prompt,
      stream: false,
    }),
  });
  if (!res.ok) {
    throw new Error(`Local Ollama error (${res.status}). Check that Ollama is running.`);
  }
  return (await res.json()) as { response: string };
}
