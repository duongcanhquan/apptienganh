import type { Metadata } from "next";
import { Be_Vietnam_Pro, Noto_Sans, Sora } from "next/font/google";
import "./globals.css";

/** Display — geometric, premium EdTech */
const sora = Sora({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

/** Body — Vietnamese + Latin */
const beVietnam = Be_Vietnam_Pro({
  variable: "--font-body",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

/** IPA / phonetic */
const notoSans = Noto_Sans({
  variable: "--font-ipa",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Speak Quest | Cao đẳng Việt Mỹ Hà Nội",
  description:
    "Mini game luyện nói tiếng Anh tương tác qua micro và camera — Speak Quest · Thành viên Tập đoàn Giáo dục EQuest",
  icons: {
    icon: [{ url: "/brand/equest-clear.png", type: "image/png" }],
    apple: [{ url: "/brand/vietmy-clear.png", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${sora.variable} ${beVietnam.variable} ${notoSans.variable} h-full antialiased`}
    >
      <body className="sq-stage font-sans text-ink">{children}</body>
    </html>
  );
}
