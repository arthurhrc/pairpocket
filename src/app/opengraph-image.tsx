import { ImageResponse } from "next/og";

export const alt = "PairPocket: finanças do casal, juntos e no controle";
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
          justifyContent: "center",
          padding: 96,
          color: "white",
          background: "linear-gradient(120deg, #4f46e5, #7c3aed)",
        }}
      >
        <div style={{ fontSize: 40, opacity: 0.85 }}>PairPocket</div>
        <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.1, marginTop: 24 }}>Finanças do casal, juntos e no controle</div>
        <div style={{ fontSize: 34, opacity: 0.85, marginTop: 32 }}>Divisão de despesas, orçamentos e metas em um só lugar</div>
      </div>
    ),
    size
  );
}
