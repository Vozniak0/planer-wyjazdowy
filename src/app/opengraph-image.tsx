import { ImageResponse } from "next/og";

export const alt = "Planer Wyjazdowy — wspólne planowanie wyjazdu";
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
          background: "#F1EDEE",
          padding: 72,
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
          }}
        >
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 20,
              background: "#181223",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="42" height="42" viewBox="0 0 64 64" fill="none">
              <path
                d="M12 45L24.5 23L34.5 38L51 19"
                stroke="#FFFFFF"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="45" r="4" fill="#FFFFFF" />
              <circle cx="51" cy="19" r="4.5" fill="#EADEF6" />
            </svg>
          </div>
          <div style={{ fontSize: 28, fontWeight: 600, color: "#181223" }}>
            Planer Wyjazdowy
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              color: "#181223",
              lineHeight: 1.08,
              letterSpacing: -1.5,
            }}
          >
            Wspólne planowanie wyjazdu bez chaosu.
          </div>
          <div
            style={{
              fontSize: 28,
              color: "#615C66",
            }}
          >
            Harmonogram · Wydatki · Ankiety · Listy · Tabele · Notatki
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
