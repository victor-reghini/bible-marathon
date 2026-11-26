import { NextResponse } from "next/server";
import { container } from "@/infrastructure/di/container";
import { handleApiError } from "@/infrastructure/http/api-helpers";

export async function GET() {
  try {
    const plans = await container.managePlansUseCase.listPublicPlans();
    return NextResponse.json({ plans });
  } catch (err) {
    return handleApiError(err);
  }
}
