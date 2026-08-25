import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

// Load Inter (matches the "Clean Sans-Serif (Inter/Geist UI)" spec)
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata = {
  title: "Cineto — Cinema Without Limits",
  description:
    "Discover movies and series from Nepal, Bollywood, Hollywood, and every country worldwide. AI-powered personalized recommendations.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans bg-obsidian text-slate-100 min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
