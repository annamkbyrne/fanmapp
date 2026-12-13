// Maps an assistant failure to a microcopy key (docs/v1-flows.md section 6, conductor decisions).

export type AssistantFailure = {
  /** HTTP status for pre-stream errors. */
  status?: number;
  /** `code` from the JSON body or from an in-stream `event: error`. */
  code?: string | null;
  /** True when fetch threw or the device is offline. */
  offline?: boolean;
};

export type AssistantErrorInfo = { key: string; kind: "error" | "limit" };

const GENERIC: AssistantErrorInfo = { key: "assistant.error.generic", kind: "error" };

export function assistantError(f: AssistantFailure): AssistantErrorInfo {
  if (f.offline) return { key: "assistant.error.offline", kind: "error" };
  const code = f.code ?? "";
  switch (code) {
    case "bad_request":
    case "bad_input":
      return { key: "assistant.error.badRequest", kind: "error" };
    case "unknown_listing":
      return { key: "assistant.error.unknownListing", kind: "error" };
    case "quota_exceeded":
      return { key: "assistant.limit.title", kind: "limit" };
    case "rate_limited":
      return { key: "assistant.error.rateLimited", kind: "error" };
    case "not_configured":
      return { key: "assistant.error.notConfigured", kind: "error" };
    case "busy":
      return { key: "assistant.error.busy", kind: "error" };
    case "unavailable":
      return { key: "assistant.error.unavailable", kind: "error" };
    case "declined":
      return { key: "assistant.error.declined", kind: "error" };
    case "method_not_allowed":
      return GENERIC;
  }
  switch (f.status) {
    case 400:
      return { key: "assistant.error.badRequest", kind: "error" };
    case 404:
      return { key: "assistant.error.unknownListing", kind: "error" };
    case 405:
      return GENERIC;
    case 429:
      return { key: "assistant.error.rateLimited", kind: "error" };
    case 503:
      return { key: "assistant.error.notConfigured", kind: "error" };
  }
  return GENERIC;
}
