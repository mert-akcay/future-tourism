import { NextResponse } from "next/server";
import { callGemini } from "@/lib/ai/gemini";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await callGemini(
      'Aşağıdaki görev için story point tahmini yap. SADECE JSON döndür: [{"key":"TEST-1","predictedPoints":3,"confidence":70,"rationale":"Kısa görev"}]'
    );
    return NextResponse.json({ status: "ok", raw: result });
  } catch (err) {
    return NextResponse.json({ status: "error", error: String(err) });
  }
}
