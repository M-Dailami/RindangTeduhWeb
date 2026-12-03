import { ImageResponse } from "next/og";

export const alt = "Rindang Teduh Warkop, Teduh Bernaung Hangat Berbincang";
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
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          backgroundColor: "#0B1F16",
          color: "#F3EBDD",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "18px",
            fontSize: 26,
            letterSpacing: "0.28em",
            textTransform: "uppercase",
            color: "#A8BFA0",
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 999,
              border: "2px solid #7C9A72",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 20,
              letterSpacing: "0.1em",
              color: "#F3EBDD",
            }}
          >
            RT
          </div>
          Warkop Polimedia
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: 86,
              fontWeight: 700,
              lineHeight: 1.05,
              maxWidth: "900px",
            }}
          >
            Rindang Teduh Warkop
          </div>
          <div style={{ fontSize: 34, color: "#A8BFA0" }}>
            Teduh Bernaung, Hangat Berbincang
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 24,
            color: "#C9D6C1",
            borderTop: "1px solid #2C4636",
            paddingTop: "26px",
          }}
        >
          <span>Menu digital NFC & QR</span>
          <span>Reservasi tempat</span>
          <span>Jakarta Selatan</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
