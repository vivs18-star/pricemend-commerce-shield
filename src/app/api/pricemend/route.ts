import { NextRequest, NextResponse } from "next/server";
import { callPricemendRest } from "@/lib/pricemend";

export async function POST(req: NextRequest) {
  try {
    const { action, payload, apiKey } = (await req.json()) as {
      action: string;
      payload?: Record<string, unknown>;
      apiKey?: string;
    };

    const p = payload || {};

    switch (action) {
      case "recall_check": {
        const result = await callPricemendRest("/v1/recalls/check", {
          method: "POST",
          body: p,
          apiKey,
        });
        return NextResponse.json(result, { status: result.status });
      }

      case "recall_batch": {
        const result = await callPricemendRest("/v1/recalls/check/batch", {
          method: "POST",
          body: p,
          apiKey,
        });
        return NextResponse.json(result, { status: result.status });
      }

      case "import_check": {
        const result = await callPricemendRest("/v1/import/check", {
          method: "POST",
          body: p,
          apiKey,
        });
        return NextResponse.json(result, { status: result.status });
      }

      case "tariff_duty": {
        const result = await callPricemendRest("/v1/tariff/duty", {
          method: "POST",
          body: p,
          apiKey,
        });
        return NextResponse.json(result, { status: result.status });
      }

      case "tariff_compare": {
        const result = await callPricemendRest("/v1/tariff/compare", {
          method: "POST",
          body: p,
          apiKey,
        });
        return NextResponse.json(result, { status: result.status });
      }

      case "hts_search": {
        const q = encodeURIComponent(String(p.q || ""));
        const result = await callPricemendRest(`/v1/hts/search?q=${q}`, { apiKey });
        return NextResponse.json(result, { status: result.status });
      }

      case "store_search": {
        const q = encodeURIComponent(String(p.q || ""));
        const country = p.country ? `&country=${encodeURIComponent(String(p.country))}` : "";
        const result = await callPricemendRest(`/v1/search?q=${q}${country}`, { apiKey });
        return NextResponse.json(result, { status: result.status });
      }

      case "eligibility": {
        const store = encodeURIComponent(String(p.store || "best_buy"));
        const purchaseDate = encodeURIComponent(String(p.purchase_date || "2026-12-01"));
        const channel = encodeURIComponent(String(p.channel || "online"));
        const condition = p.condition ? `&condition=${encodeURIComponent(String(p.condition))}` : "";
        const [elig, score] = await Promise.all([
          callPricemendRest(
            `/v1/eligibility?store=${store}&purchase_date=${purchaseDate}&channel=${channel}${condition}`,
            { apiKey }
          ),
          callPricemendRest(`/v1/merchants/${store}/score`, { apiKey }),
        ]);
        return NextResponse.json(
          {
            ok: elig.ok,
            status: elig.status,
            data: { eligibility: elig.data, merchantScore: score.ok ? score.data : null },
          },
          { status: elig.status }
        );
      }

      case "checkout_guardrail": {
        const result = await callPricemendRest("/v1/checkout/guardrail", {
          method: "POST",
          body: p,
          apiKey,
        });
        return NextResponse.json(result, { status: result.status });
      }

      default:
        return NextResponse.json({ error: `Unsupported action: ${action}` }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown server error" },
      { status: 500 }
    );
  }
}
