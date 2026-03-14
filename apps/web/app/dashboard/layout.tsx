import type { ReactNode } from "react";
import DashboardShell from "./components/DashboardShell";

export const metadata = {
  title: "Dashboard — OpenSchools",
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
