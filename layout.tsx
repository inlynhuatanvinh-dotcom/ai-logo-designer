import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Logo Designer | Vector Studio",
  description: "Thiết kế logo vector cho thương hiệu đồ uống, quán cà phê và trà sữa.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
