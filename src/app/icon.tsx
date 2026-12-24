/* eslint-disable @next/next/no-img-element */
import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  const imgPath = path.join(process.cwd(), "public", "logo.png");
  const buf = readFileSync(imgPath);
  const mime =
    buf[0] === 0xff && buf[1] === 0xd8 ? "image/jpeg" : "image/png";
  const dataUrl = `data:${mime};base64,${buf.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "transparent",
        }}
      >
        <img
          src={dataUrl}
          alt="Virasat Verdict"
          width={70}
          height={70}
          style={{
            objectFit: "cover",
          }}
        />
      </div>
    ),
    { ...size }
  );
}
