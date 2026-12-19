import { NextResponse } from "next/server";
import { OPENAPI_V1_SPEC } from "@/lib/platform/api-v1";

export function GET() {
  return NextResponse.json(OPENAPI_V1_SPEC);
}
