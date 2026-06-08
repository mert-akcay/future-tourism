import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const url = process.env.JIRA_BACKLOG_URL;
  const token = process.env.JIRA_TEAM_BEARER_TOKEN;

  if (!url || !token) {
    return NextResponse.json({
      status: "env_missing",
      JIRA_BACKLOG_URL: url ? "SET" : "MISSING",
      JIRA_TEAM_BEARER_TOKEN: token ? "SET" : "MISSING",
    });
  }

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({ status: "http_error", httpStatus: res.status, body: text.slice(0, 500) });
    }

    const data = await res.json();
    return NextResponse.json({
      status: "ok",
      total: data.total,
      count: data.issues?.length ?? 0,
      firstKey: data.issues?.[0]?.key,
      firstTitle: data.issues?.[0]?.fields?.summary,
    });
  } catch (err: unknown) {
    return NextResponse.json({ status: "fetch_error", error: String(err) });
  }
}
