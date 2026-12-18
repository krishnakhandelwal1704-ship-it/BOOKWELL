export interface TenantHeaders {
  userId?: string;
  businessId?: string;
}

export async function bookwellApi<T>(
  path: string,
  options: RequestInit & { tenant?: TenantHeaders } = {}
): Promise<T> {
  const { tenant, headers, ...rest } = options;
  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has("Content-Type") && rest.body) {
    mergedHeaders.set("Content-Type", "application/json");
  }
  if (tenant?.userId) mergedHeaders.set("x-user-id", tenant.userId);
  if (tenant?.businessId) mergedHeaders.set("x-business-id", tenant.businessId);

  const res = await fetch(path, {
    ...rest,
    headers: mergedHeaders,
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `API request failed (${res.status})`);
  }
  return data as T;
}

export const publicBookingApi = {
  getBusinessInfo: (slug: string) =>
    bookwellApi<{ business: unknown; services: unknown[] }>(
      `/api/v1/public/${encodeURIComponent(slug)}/info`
    ),
  getSlots: (slug: string, params: { date: string; serviceId: string }) =>
    bookwellApi<{ slots: Array<{ startsAt: string; endsAt: string; staffUserId: string }> }>(
      `/api/v1/public/${encodeURIComponent(slug)}/slots?date=${encodeURIComponent(params.date)}&serviceId=${encodeURIComponent(params.serviceId)}`
    ),
  holdBooking: (
    slug: string,
    payload: {
      serviceId: string;
      staffUserId?: string;
      startsAt: string;
      customerName: string;
      customerEmail: string;
      customerPhone?: string;
    }
  ) =>
    bookwellApi<{ booking: unknown }>(
      `/api/v1/public/${encodeURIComponent(slug)}/bookings/hold`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),
};
