import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "DBC — Digital Business Creation",
  description:
    "Delegate a task to AI — and finally launch the thing. DBC walks coaches, creators and agencies through 7 steps to a launched digital business, with Marcela West and Dex, your DBC co-pilot.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main>{children}</main>
        <footer className="border-t border-white/10 py-10 text-center text-sm text-white/50">
          © 2026 Marcela West · Digital Business Creation · Dex is the DBC Co-Pilot
        </footer>
      </body>
    </html>
  );
}
