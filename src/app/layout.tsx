import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EasyTier 公共打洞服务",
  description: "EasyTier 公共打洞服务地址与使用说明",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
