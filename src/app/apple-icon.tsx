import { ImageResponse } from "next/og";
import { MEWMAX_LOGO_DATA_URI } from "@/lib/brand-logo";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#18181c" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={MEWMAX_LOGO_DATA_URI} alt="" width={180} height={180} />
      </div>
    ),
    size,
  );
}
