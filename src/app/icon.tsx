import { ImageResponse } from "next/og";
import { MEWMAX_LOGO_DATA_URI } from "@/lib/brand-logo";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#18181c" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={MEWMAX_LOGO_DATA_URI} alt="" width={512} height={512} />
      </div>
    ),
    size,
  );
}
