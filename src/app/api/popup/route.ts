import { NextResponse } from 'next/server';

import { fetchPopup } from "@/services/popupService";

export async function GET(request: Request) {
    console.log("[API Popup] GET /api/popup - request received");

    const info = await fetchPopup();
    console.log("[API Popup] fetchPopup result:", info);
    console.log("[API Popup] Result type:", typeof info);
    console.log("[API Popup] Is array:", Array.isArray(info));
    console.log("[API Popup] Length:", info?.length);
    console.log("[API Popup] First item (info[0]):", info?.[0]);

    if (!info || info.length === 0) {
        console.error("[API Popup] ERROR: No popup data available - returning 500");
        return NextResponse.json(
            { error: "No popup data available", enabled: false },
            { status: 500 }
        );
    }

    console.log("[API Popup] Sending response with title:", info[0].title, "enabled:", info[0].enabled);
    return NextResponse.json({
        "title": info[0].title,
        "content": info[0].content,
        "button_text": info[0].button_text,
        "button_link": info[0].button_link,
        "enabled": info[0].enabled
    }, {
        headers: {
            "Cache-Control": process.env.NODE_ENV === "development" ? "no-store" : "public, max-age=21600, s-maxage=21600, stale-while-revalidate=3600"
        }
    });

}