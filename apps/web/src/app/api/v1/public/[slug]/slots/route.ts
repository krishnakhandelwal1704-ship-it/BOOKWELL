import {
  apiErrorResponse,
  getPublicSlots,
} from "@src/lib/server/public-bookings";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const url = new URL(request.url);
    return Response.json(
      await getPublicSlots(slug, {
        date: url.searchParams.get("date"),
        serviceId: url.searchParams.get("serviceId"),
      })
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
