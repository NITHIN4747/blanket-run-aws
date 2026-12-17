import type { Metadata } from "next";
import { RoleProvider } from "@/context/RoleContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "Blanket Run — Atomic Winter Relief Dispatch",
  description: "Event-driven winter relief dispatch system on AWS",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="ambient-backdrop" aria-hidden="true" />
        <div style={{ position: "relative", zIndex: 1 }}>
          <RoleProvider>{children}</RoleProvider>
        </div>
      </body>
    </html>
  );
}
