import { trackPublicGet } from "@/lib/analytics";
import { getApprovedById, publicEntryFields } from "@/lib/entries";
import { apiError } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Props) {
  await trackPublicGet(
    request.headers.get("user-agent"),
    "entry_by_id",
    "api",
  );
  const { id } = await params;
  const entry = await getApprovedById(id);
  if (!entry) {
    return apiError(404, "not_found", "Approved entry not found");
  }
  return Response.json({ data: publicEntryFields(entry) });
}
