import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-api";
import { uploadMediaBytes } from "@/lib/blog-store";
import { audit, clientIp, randomUUID } from "@/lib/team-access";


const TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

export async function POST(req: Request) {
  const auth = await requireAdmin(req, "blogs.edit");
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File))
    return NextResponse.json({ error: "Choose an image file." }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext)
    return NextResponse.json({ error: "Use a PNG, JPG, WebP, AVIF or GIF image." }, { status: 400 });
  if (file.size > 8_000_000)
    return NextResponse.json({ error: "Image must be under 8 MB." }, { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const key = `blog/${new Date().toISOString().slice(0, 10)}-${randomUUID()}.${ext}`;
  const url = await uploadMediaBytes(bytes, key, file.type);
  if (!url)
    return NextResponse.json(
      { error: "Image upload failed. Media storage unavailable." },
      { status: 503 }
    );
  await audit(auth.actor.email, "blog.upload_image", key, `${file.size} bytes`, clientIp(req));
  return NextResponse.json({ ok: true, url, key });
}
