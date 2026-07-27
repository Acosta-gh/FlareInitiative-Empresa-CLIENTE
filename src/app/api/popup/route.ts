import { NextResponse } from 'next/server';

import { fetchPopup } from "@/services/popupService";

export async function GET(request: Request) {

    const info = await fetchPopup();
    console.log("info:", info);
     return NextResponse.json({
        "title": info[0].title,
        "content": info[0].content,
        "button_text": info[0].button_text,
        "button_link": info[0].button_link,
        "enabled": info[0].enabled
    }, {
        headers: {
            "Cache-Control": "public, max-age=21600, s-maxage=21600, stale-while-revalidate=3600"
        }
    });

}