export interface PagesEnv {
  DB: D1Database;
  SITE_ENCRYPTION_KEY?: string;
  SITE_ADMIN_PASSWORD?: string;
}

export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

export function isHttpsRequest(request: Request): boolean {
  try {
    const url = new URL(request.url);
    return url.protocol === 'https:';
  } catch {
    return false;
  }
}
