// Author: @mabae / ahura
import { ImageResponse } from "next/og";

export const alt = "شیفتر یدک | مرجع تخصصی قطعات و لوازم یدکی موتورسیکلت";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background:
            "linear-gradient(135deg, #0b132b 0%, #111f42 55%, #1d4ed8 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              padding: "10px 22px",
              borderRadius: "999px",
              background: "rgba(37, 99, 235, 0.35)",
              border: "1px solid rgba(147, 197, 253, 0.45)",
              fontSize: 22,
              fontWeight: 700,
              color: "#93c5fd",
            }}
          >
            SHIFTER YADAK · OEM FITMENT &amp; PARTS
          </div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: "#cbd5e1",
            }}
          >
            shifteryadak.ir
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
          }}
        >
          <div
            style={{
              fontSize: 64,
              fontWeight: 900,
              letterSpacing: "-0.02em",
              color: "#ffffff",
            }}
          >
            Shifter Yadak | Motorcycle Parts
          </div>
          <div
            style={{
              fontSize: 30,
              color: "#e2e8f0",
              maxWidth: "960px",
              lineHeight: 1.4,
            }}
          >
            Honda Click · Bajaj Pulsar · TVS Apache · Benelli · Yamaha · CG125
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "20px",
            alignItems: "center",
          }}
        >
          <div
            style={{
              padding: "12px 24px",
              borderRadius: "12px",
              background: "rgba(15, 23, 42, 0.65)",
              border: "1px solid rgba(148, 163, 184, 0.3)",
              fontSize: 20,
              color: "#f1f5f9",
            }}
          >
            100% Genuine OEM Verification
          </div>
          <div
            style={{
              padding: "12px 24px",
              borderRadius: "12px",
              background: "rgba(15, 23, 42, 0.65)",
              border: "1px solid rgba(148, 163, 184, 0.3)",
              fontSize: 20,
              color: "#f1f5f9",
            }}
          >
            AI Visual &amp; Fitment Search
          </div>
          <div
            style={{
              padding: "12px 24px",
              borderRadius: "12px",
              background: "rgba(15, 23, 42, 0.65)",
              border: "1px solid rgba(148, 163, 184, 0.3)",
              fontSize: 20,
              color: "#f1f5f9",
            }}
          >
            Fast Nationwide Iran Delivery
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
