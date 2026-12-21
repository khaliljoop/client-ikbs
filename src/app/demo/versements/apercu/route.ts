export const runtime = "nodejs";

const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development" || process.env.IKBS_PAYMENT_PREVIEW_DEMO !== "1") {
    return new Response(null, { status: 404, headers });
  }
  const host = request.headers.get("host") ?? "";
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host) ||
      request.headers.get("origin") !== `http://${host}` || request.headers.get("x-ikbs-request") !== "1") {
    return new Response(null, { status: 403, headers });
  }
  const length = Number(request.headers.get("content-length"));
  if (!Number.isSafeInteger(length) || length < 1 || length > 16_384) {
    return new Response(null, { status: 413, headers });
  }
  try {
    const result = await fetch("http://127.0.0.1:18420/synthetic-payment-preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: await request.text(),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(3000),
    });
    return new Response(result.body, { status: result.status, headers: { ...headers, "Content-Type": "application/json" } });
  } catch {
    return Response.json({ message: "Le service de démonstration est indisponible." }, { status: 503, headers });
  }
}
