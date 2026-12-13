import { ImageResponse } from "next/og";

export const alt =
  "TRUSTA — la plateforme communautaire où la communauté s'informe, s'entraide et cotise pour faire des projets.";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #062a1f 0%, #0b3d2e 60%, #135641 100%)",
          color: "#faf6ec",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 28,
          }}
        >
          <div
            style={{
              width: 132,
              height: 132,
              borderRadius: 28,
              background: "#d4af37",
              color: "#062a1f",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 92,
              fontWeight: 700,
            }}
          >
            T
          </div>
          <div style={{ display: "flex", fontSize: 120, fontWeight: 700, letterSpacing: 14 }}>
            TRU
            <span style={{ color: "#d4af37", display: "flex" }}>S</span>TA
          </div>
        </div>
        <div
          style={{
            marginTop: 40,
            fontSize: 40,
            color: "#e9cf7a",
            display: "flex",
          }}
        >
          Find your Kindred — ta parole vaut de l&apos;or
        </div>
        <div
          style={{
            marginTop: 24,
            fontSize: 28,
            color: "#faf6ec",
            opacity: 0.75,
            display: "flex",
          }}
        >
          Entraide · Projets · Cotisations · Confiance
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
