import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "bootstrap/dist/css/bootstrap.min.css";
import { BootstrapClient } from "../bootstrap-client";
import AdminLayout from "@/../components/admin/AdminLayout";
import AuthGuard from "../../../components/AdminGuard";


const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "LJ Fitness Gym",
  icons: {
    icon: "/Metallic LJ Fitness Gym Logo (1).png",
    apple: "/Metallic LJ Fitness Gym Logo (1).png",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {

  return (
      <>
        <AuthGuard>
          <AdminLayout>{children}</AdminLayout>
        </AuthGuard>
        <BootstrapClient />
      </>
  );
}
