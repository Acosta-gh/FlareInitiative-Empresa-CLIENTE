import { NextRequest, NextResponse } from "next/server";
import { listEventsPage } from "@/lib/content";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const page = Number(request.nextUrl.searchParams.get("page") || "1");
  const perPage = Number(request.nextUrl.searchParams.get("perPage") || "33");
  return NextResponse.json(listEventsPage(page, perPage));
}
