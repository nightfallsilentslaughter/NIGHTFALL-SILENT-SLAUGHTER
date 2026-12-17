import { NextResponse } from "next/server";
import { getPublicPortfolioData } from "@/lib/public-portfolio";

export async function GET() {
  const data = await getPublicPortfolioData();
  return NextResponse.json(data);
}
