import type { Metadata, Viewport } from "next";
import { Fredoka } from "next/font/google";
import { SoundProvider } from "@/components/SoundProvider";
import { SpaceBackdrop } from "@/components/SpaceBackdrop";
import "./globals.css";

const fredoka = Fredoka({
  subsets: ["latin"],
  variable: "--font-fredoka",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ARS Games",
  description: "Educational games for ARS. Robot Tug of War is the first.",
};

export const viewport: Viewport = {
  themeColor: "#07111f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fredoka.variable} h-full`}>
      <body className="min-h-full font-sans antialiased">
        <SpaceBackdrop />
        <SoundProvider>{children}</SoundProvider>
      </body>
    </html>
  );
}
