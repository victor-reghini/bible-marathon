import { NextResponse } from "next/server";
import { CreateEnrollmentSchema } from "@/application/dtos/schemas";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const enrollments = await container.enrollmentRepo.findByUserId(user.uid);
    return NextResponse.json({ enrollments });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();
    const parsed = CreateEnrollmentSchema.parse(body);
    const enrollment = await container.manageEnrollmentsUseCase.enroll(
      user.uid,
      parsed,
    );
    return NextResponse.json({ enrollment }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
