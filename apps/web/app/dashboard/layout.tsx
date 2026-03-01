import type { ReactNode } from "react";
import DashboardSidebar from "./components/DashboardSidebar";
import DashboardHeader from "./components/DashboardHeader";
import SessionTracker from "@/app/components/SessionTracker";

export const metadata = {
  title: "Dashboard — OpenSchools",
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen" style={{ background: "var(--background)" }}>
      <SessionTracker />
      <DashboardSidebar />
      <main className="flex-1 min-w-0 flex flex-col min-h-screen">
        <DashboardHeader />
        {children}
      </main>
    </div>
  );
}
