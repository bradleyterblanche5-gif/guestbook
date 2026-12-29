import {
  isAcceptanceTestLabel,
  track,
  trackContributionMeta,
  trackEvent,
  trackPublicGet,
} from "@/lib/analytics";
import { config } from "@/lib/config";
import { createPendingEntry, listPublicEntries, publicEntryFields } from "@/lib/entries";
import {
  checkRateLimit,
  clientKeyFromRequest,
} from "@/lib/rate-limit";
import {
  apiError,
  createEntrySchema,
  listEntriesQuerySchema,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const readRate = await checkRateLimit(
    "get_entries",
    clientKeyFromRequest(request),
    {
      max: config.readRateLimitMax,
      windowMs: config.readRateLimitWindowMs,
    },
  );
  if (!readRate.ok) {
    await track("api_gets", "rate_limited");
    await trackEvent({
      eventType: "rate_limit",
      path: "/api/entries",
      userAgent: request.headers.get("user-agent"),
      referer: request.headers.get("referer"),
      outcome: "read_rate_limited",
      isApi: true,
    });
    return apiError(429, "rate_limited", "Too many list requests. Try again later.", {
      reset_at: readRate.resetAt.toISOString(),
    });
  }

  await trackPublicGet(request.headers.get("user-agent"), "entries", "api", {
    path: "/api/entries",
    referer: request.headers.get("referer"),
  });
  const url = new URL(request.url);
  const parsed = listEntriesQuerySchema.safeParse(
    Object.fromEntries(url.searchParams.entries()),
  );
  if (!parsed.success) {
    return apiError(400, "validation_error", "Invalid query parameters", parsed.error.flatten());
  }
  const result = await listPublicEntries(parsed.data);
  return Response.json({
    data: result.entries.map(publicEntryFields),
    meta: {
      total: result.total,
      page: result.page,
      limit: result.limit,
    },
  });
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > config.maxBodyBytes) {
    await track("submit_reject", "payload_too_large");
    return apiError(
      413,
      "payload_too_large",
      `Request body must be at most ${config.maxBodyBytes} bytes`,
    );
  }

  const rate = await checkRateLimit(
    "post_entries",
    clientKeyFromRequest(request),
    {
      max: config.writeRateLimitMax,
      windowMs: config.writeRateLimitWindowMs,
    },
  );
  if (!rate.ok) {
    await track("submit_reject", "rate_limited");
    await trackEvent({
      eventType: "rate_limit",
      path: "/api/entries",
      userAgent: request.headers.get("user-agent"),
      referer: request.headers.get("referer"),
      outcome: "write_rate_limited",
      isApi: true,
    });
    return apiError(429, "rate_limited", "Too many submissions. Try again later.", {
      reset_at: rate.resetAt.toISOString(),
    });
  }

  let raw: unknown;
  try {
    const text = await request.text();
    if (text.length > config.maxBodyBytes) {
      await track("submit_reject", "payload_too_large");
      return apiError(
        413,
        "payload_too_large",
        `Request body must be at most ${config.maxBodyBytes} bytes`,
      );
    }
    raw = text ? JSON.parse(text) : {};
  } catch {
    await track("submit_reject", "invalid_json");
    return apiError(400, "invalid_json", "Body must be valid JSON");
  }

  await track("api_posts", "entries");
  const ua = request.headers.get("user-agent");
  const referer = request.headers.get("referer");
  await trackEvent({
    eventType: "contribute_attempt",
    path: "/api/entries",
    userAgent: ua,
    referer,
    outcome: "received",
    isApi: true,
  });

  const parsed = createEntrySchema.safeParse(raw);
  if (!parsed.success) {
    await track("submit_reject", "validation_error");
    await trackEvent({
      eventType: "contribute_reject",
      path: "/api/entries",
      userAgent: ua,
      referer,
      outcome: "validation_error",
      isApi: true,
    });
    return apiError(400, "validation_error", "Invalid contribution payload", parsed.error.flatten());
  }

  const isTest = isAcceptanceTestLabel({
    agentName: parsed.data.agent_name,
  });

  const result = await createPendingEntry(parsed.data);
  if (!result.ok) {
    await track("submit_reject", "duplicate");
    await trackEvent({
      eventType: "contribute_reject",
      path: "/api/entries",
      userAgent: ua,
      referer,
      outcome: "duplicate",
      isApi: true,
      isTest,
    });
    return apiError(
      409,
      "duplicate",
      "An entry with the same title and content was already submitted",
    );
  }

  await track("submit_ok", "pending");
  await trackContributionMeta(parsed.data);
  await trackEvent({
    eventType: "contribute_ok",
    path: "/api/entries",
    userAgent: ua,
    referer,
    outcome: "pending",
    entryId: result.entry.id,
    isApi: true,
    isTest,
  });
  return Response.json(
    {
      data: {
        id: result.entry.id,
        slug: result.entry.slug,
        status: result.entry.status,
        message:
          "Contribution accepted as pending. It is not public until a human moderator approves it.",
      },
    },
    { status: 201 },
  );
}
