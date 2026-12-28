import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pricemend Commerce Shield — Reseller, Duty & MCP Copilot",
  description:
    "Live customer copilot powered by Pricemend REST API and Remote MCP Server: product recall screening, US/UK/EU import duty & landed cost, checkout return guardrails, and live MCP tool execution.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
