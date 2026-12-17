import type { Metadata } from "next";
import { RoleProvider } from "@/context/RoleContext";

export const metadata: Metadata = {
  title: "Blanket Run — Atomic Winter Relief Dispatch",
  description: "Event-driven winter relief dispatch system on AWS",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, -apple-system, sans-serif", margin: 0, background: "#0b0f14", color: "#f1f5f9" }}>
        <RoleProvider>{children}</RoleProvider>
      </body>
    </html>
  );
}
