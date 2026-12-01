import type { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { getViewer } from "@/lib/session/viewer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Code Blocks Arduino | ELLP UTFPR",
  description:
    "Plataforma educacional para transição da lógica visual em blocos para código Arduino C/C++.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const viewer = await getViewer();
  return (
    <html lang="pt-BR">
      <body className="flex min-h-dvh flex-col bg-slate-50 text-slate-900 antialiased">
        <Header viewer={viewer} />
        <div className="flex flex-1 flex-col">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
