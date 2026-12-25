import { ImageResponse } from "next/og";
import { MEWMAX_LOGO_DATA_URI } from "@/lib/brand-logo";

/**
 * /favicon.ico fallback (2026-12-25).
 *
 * Browsers, Google and older crawlers still request /favicon.ico
 * directly even when /icon.svg and /icon are declared. There is no
 * binary .ico in the repo (pushes are text-only), so this route
 * renders the approved split scan logo at 48x48 and wraps the PNG
 * in a real ICO container. Same logo, no design change.
 */

const SIZE = 48;

export async function GET() {
  const png = new Uint8Array(
    await new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            background: "#18181c",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={MEWMAX_LOGO_DATA_URI} alt="" width={SIZE} height={SIZE} />
        </div>
      ),
      { width: SIZE, height: SIZE }
    ).arrayBuffer()
  );

  // ICO container: ICONDIR (6 bytes) + one ICONDIRENTRY (16 bytes)
  // pointing at the embedded PNG.
  const ico = new Uint8Array(22 + png.length);
  const view = new DataView(ico.buffer);
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type: icon
  view.setUint16(4, 1, true); // image count
  ico[6] = SIZE; // width
  ico[7] = SIZE; // height
  ico[8] = 0; // palette colours
  ico[9] = 0; // reserved
  view.setUint16(10, 1, true); // colour planes
  view.setUint16(12, 32, true); // bits per pixel
  view.setUint32(14, png.length, true); // embedded PNG size
  view.setUint32(18, 22, true); // offset of embedded PNG
  ico.set(png, 22);

  return new Response(ico, {
    headers: {
      "Content-Type": "image/x-icon",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
