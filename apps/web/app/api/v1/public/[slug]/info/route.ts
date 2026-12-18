import {
  apiErrorResponse,
  getPublicBusinessInfo,
} from "@src/lib/server/public-bookings";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    return Response.json(await getPublicBusinessInfo(slug));
  } catch (error) {
    return apiErrorResponse(error);
  }
}
