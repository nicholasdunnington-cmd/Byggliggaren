import { QRCodeSVG } from "qrcode.react";
import logo from "@/assets/logo.jpeg";
import pizzaLogo from "@/assets/pizza-logo.webp";
import loggenIcon from "@/assets/personalloggen-icon.png.asset.json";

// Projekt som skapas från och med detta datum får Byggliggarens logga
// centrerad i QR-koden. Äldre projekt behåller sin ursprungliga QR-kod
// oförändrad, så redan utskrivna skyltar ser exakt likadana ut.
export const QR_LOGO_SINCE = "2026-08-18T00:00:00.000Z";

export function projectHasLogoQr(createdAt?: string | null) {
  if (!createdAt) return false;
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return false;
  return created.getTime() >= new Date(QR_LOGO_SINCE).getTime();
}

type Props = {
  value: string;
  /** Renderad pixelstorlek på QR-koden. */
  size: number;
  withLogo: boolean;
  className?: string;
  style?: React.CSSProperties;
  brand?: "byggliggaren" | "pizza" | "personalloggen";
};

export function CheckinQr({ value, size, withLogo, className, style, brand = "byggliggaren" }: Props) {
  const isPizza = brand === "pizza";
  const isLoggen = brand === "personalloggen";
  // Med logga i mitten används högsta felkorrigeringsnivån (H) så att koden
  // fortfarande läses av utan problem trots att en del moduler döljs.
  // Loggan är liggande (ca 1034x336 px) – behåll proportionerna så att den
  // inte ser uttöjd ut i mitten av koden.
  const LOGO_ASPECT = isPizza || isLoggen ? 1 : 1034 / 336;
  const logoWidth = Math.round(size * (isPizza || isLoggen ? 0.22 : 0.26));
  const logoHeight = Math.round(logoWidth / LOGO_ASPECT);

  return (
    <QRCodeSVG
      value={value}
      size={size}
      level={withLogo ? "H" : "M"}
      className={className}
      style={style}
      marginSize={withLogo ? 1 : 0}
      imageSettings={
        withLogo
          ? {
              src: isLoggen ? loggenIcon.url : isPizza ? pizzaLogo : logo,
              height: logoHeight,
              width: logoWidth,
              excavate: true,
           }
          : undefined
      }
    />
  );
}

