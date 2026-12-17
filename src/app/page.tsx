import React from "react";
import { BentoLanding } from "@/components/landing/BentoLanding";
import { getPublicPortfolioData } from "@/lib/public-portfolio";
import { getAuthenticatedStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [staff, portfolio] = await Promise.all([
    getAuthenticatedStaff(),
    getPublicPortfolioData(),
  ]);

  const allowLocalDev =
    process.env.NODE_ENV !== "production" &&
    process.env.ALLOW_LOCAL_DEV_LOGIN === "true";

  return (
    <BentoLanding
      initialUser={staff}
      initialPortfolio={portfolio}
      allowLocalDevLogin={allowLocalDev}
    />
  );
}
