import { NextResponse } from "next/server";
import { getPopup } from "@/lib/content";

export const dynamic = "force-dynamic";

export async function GET() {
  const popup = getPopup();
  if (!popup) {
    return NextResponse.json({ error: "No popup data available", enabled: false }, { status: 500 });
  }
  return NextResponse.json(
    {
      title: popup.title,
      content: popup.content,
      button_text: popup.button_text,
      button_link: popup.button_link,
      enabled: popup.enabled,
    },
    {
      headers: {
        "Cache-Control":
          process.env.NODE_ENV === "development"
            ? "no-store"
            : "public, max-age=21600, s-maxage=21600, stale-while-revalidate=3600",
      },
    }
  );
}
