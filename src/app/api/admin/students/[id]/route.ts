import { NextResponse } from "next/server";
import { createStudentService } from "@/lib/admin/access";
import { parseStudentId, toErrorResponse } from "@/lib/admin/http";

export const dynamic = "force-dynamic";

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  try {
    const service = await createStudentService();
    await service.revoke(parseStudentId(params.id));
    return NextResponse.json({
      success: true,
      message: "Student registration removed successfully",
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
