import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { prisma } from "@repo/database";
import AdminSidebar from "./components/AdminSidebar";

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

  const user = await prisma.user.findFirst({
    where: { clerk_user_id: userId },
    select: { role: true },
  });

  if (!user || user.role !== "ADMIN") redirect("/");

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
