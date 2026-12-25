import { ImageResponse } from "next/og";
import { MEWMAX_LOGO_DATA_URI } from "@/lib/brand-logo";

export const alt = "MewMax split scan logo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#18181c",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={MEWMAX_LOGO_DATA_URI} alt="" width={560} height={560} />
      </div>
    ),
    size,
  );
}
