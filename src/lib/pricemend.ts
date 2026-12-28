const PRICEMEND_BASE = "https://pricemend.com";

export function resolvePricemendKey(overrideKey?: string): string {
  const trimmed = overrideKey?.trim();
  if (trimmed) return trimmed;
  return process.env.PRICEMEND_API_KEY?.trim() || "";
}

export async function callPricemendRest(
  path: string,
  options: {
    method?: "GET" | "POST";
    body?: unknown;
    apiKey?: string;
  } = {}
) {
  const key = resolvePricemendKey(options.apiKey);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (key) {
    headers["Authorization"] = `Bearer ${key}`;
  }

  const res = await fetch(`${PRICEMEND_BASE}${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });

  const text = await res.text();
  let data: unknown = text;
  try {
    data = JSON.parse(text);
  } catch {
    // Keep raw text if non-JSON
  }

  return {
    ok: res.ok,
    status: res.status,
    data,
  };
}

export async function callPricemendMcp(
  method: "tools/list" | "tools/call",
  params: Record<string, unknown> = {},
  apiKey?: string
) {
  const key = resolvePricemendKey(apiKey);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  if (key) {
    headers["Authorization"] = `Bearer ${key}`;
  }

  const res = await fetch(`${PRICEMEND_BASE}/mcp`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method,
      params,
    }),
    cache: "no-store",
  });

  const raw = await res.text();
  let parsed: unknown = null;

  // Handle Streamable HTTP SSE format (`event: message\ndata: {...}`) or plain JSON
  if (raw.includes("data:")) {
    const dataLines = raw
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .filter(Boolean);

    for (let i = dataLines.length - 1; i >= 0; i--) {
      try {
        parsed = JSON.parse(dataLines[i]);
        break;
      } catch {
        // continue
      }
    }
  } else {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = { raw };
    }
  }

  return {
    ok: res.ok,
    status: res.status,
    data: parsed,
  };
}
