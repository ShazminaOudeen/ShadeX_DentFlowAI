import type { Metadata } from "next";
import { RoleProvider } from "@/components/RoleProvider";
import { TimerProvider } from "@/components/TimerProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "DentFlowAI",
  description:
    "Clinical voice-to-FDI charting, itemized LKR quoting, bilingual patient handouts, and follow-up tracking by Team ShadeX (SparkX '26).",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: ["/icon.svg"],
    apple: ["/icon.svg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Sinhala:wght@400;500;600;700&family=Noto+Sans+Tamil:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen antialiased">
        <RoleProvider>
          <TimerProvider>{children}</TimerProvider>
        </RoleProvider>
      </body>
    </html>
  );
}
