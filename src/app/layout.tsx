import type { Metadata } from "next";
import { Be_Vietnam_Pro, Noto_Sans, Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
});

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-body",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const notoSans = Noto_Sans({
  variable: "--font-ipa",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Speak Quest | Cao đẳng Việt Mỹ Hà Nội",
  description:
    "Mini game luyện nói tiếng Anh tương tác qua micro và camera — Speak Quest · Thành viên Tập đoàn Giáo dục EQuest",
  icons: {
    icon: [{ url: "/brand/equest.png", type: "image/png" }],
    apple: [{ url: "/brand/vietmy-blue.png", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${outfit.variable} ${beVietnam.variable} ${notoSans.variable} h-full antialiased`}
    >
      <body className="sq-stage font-sans text-ink">{children}</body>
    </html>
  );
}
