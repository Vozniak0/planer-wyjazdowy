import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#181223",
          borderRadius: 40,
        }}
      >
        <svg
          width="112"
          height="112"
          viewBox="0 0 64 64"
          fill="none"
        >
          <path
            d="M12 45L24.5 23L34.5 38L51 19"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="45" r="4" fill="#FFFFFF" />
          <circle cx="51" cy="19" r="4.5" fill="#EADEF6" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
