import { NextRequest, NextResponse } from "next/server";
import { callPricemendMcp } from "@/lib/pricemend";

export async function POST(req: NextRequest) {
  try {
    const { method, params, apiKey } = (await req.json()) as {
      method: "tools/list" | "tools/call";
      params?: Record<string, unknown>;
      apiKey?: string;
    };

    if (method !== "tools/list" && method !== "tools/call") {
      return NextResponse.json({ error: "Unsupported MCP method" }, { status: 400 });
    }

    const result = await callPricemendMcp(method, params || {}, apiKey);
    return NextResponse.json(result, { status: result.status });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "MCP proxy error" },
      { status: 500 }
    );
  }
}
