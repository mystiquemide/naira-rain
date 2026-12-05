import { ImageResponse } from "next/og";

export const alt = "Naira Rain: guests spray dollars, the celebrant gets naira, an agent pays the vendors";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#151515", color: "#fff", padding: 72 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 36, fontWeight: 600 }}>
          <div style={{ display: "flex", width: 56, height: 56, background: "#fff", color: "#151515", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 700 }}>N</div>
          Naira Rain
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 84, lineHeight: 1.05, fontWeight: 500 }}>Spray dollars. Pay the party in naira.</div>
          <div style={{ display: "flex", fontSize: 32, color: "#bae0cf" }}>An onchain agent pays the DJ and MC. Live on Celo mainnet.</div>
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "#9a9a98" }}>Agent #10223 · Altana session · Textile FX · nairarain.midelabs.xyz</div>
      </div>
    ),
    size,
  );
}
