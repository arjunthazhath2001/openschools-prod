import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import AdminSidebar from "./components/AdminSidebar";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export const metadata: Metadata = {
  title: "Admin Panel – OpenSchools",
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = await auth();

  if (!userId) redirect("/sign-in");

  const res  = await fetch(`${API}/auth/role/${userId}`, { cache: "no-store" });
  const data = res.ok ? await res.json() : { role: null };

  if (data.role !== "ADMIN") redirect("/");

  return (
    <div
      className="flex h-screen overflow-hidden bg-gray-950 text-gray-100"
      style={{ colorScheme: "dark" }}
    >
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-8">{children}</main>
    </div>
  );
}
