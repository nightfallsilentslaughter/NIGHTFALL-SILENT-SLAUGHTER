import React from "react";
import { redirect } from "next/navigation";
import { StaffDashboard } from "@/components/dashboard/StaffDashboard";
import { getAuthenticatedStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const staff = await getAuthenticatedStaff();
  if (!staff) {
    redirect("/");
  }

  return <StaffDashboard initialUser={staff} />;
}
