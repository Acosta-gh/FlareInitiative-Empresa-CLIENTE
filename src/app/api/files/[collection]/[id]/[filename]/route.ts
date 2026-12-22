import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { UPLOAD_DIR } from "@/lib/config";
import { contentTypeForFilename } from "@/lib/storage";
import { isSafeComponent } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ collection: string; id: string; filename: string }> }
) {
  const { collection, id, filename } = await context.params;
  if (!["events", "team", "content"].includes(collection)) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
  if (!isSafeComponent(id) || !isSafeComponent(filename)) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const filePath = path.join(UPLOAD_DIR, collection, id, filename);
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
  const bytes = fs.readFileSync(filePath);
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": contentTypeForFilename(filename),
      "Content-Length": String(bytes.length),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
