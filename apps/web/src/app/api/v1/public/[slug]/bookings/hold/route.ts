import {
  apiErrorResponse,
  createPublicBookingHold,
  parseJsonBody,
} from "@src/lib/server/public-bookings";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await parseJsonBody(request);
    return Response.json(await createPublicBookingHold(slug, body), { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
