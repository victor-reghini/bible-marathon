import { NextResponse } from "next/server";
import { container } from "@/infrastructure/di/container";
import { handleApiError } from "@/infrastructure/http/api-helpers";

export async function GET() {
  try {
    const books = await container.bibleRepo.findAllBooks();
    return NextResponse.json({ books });
  } catch (err) {
    return handleApiError(err);
  }
}
