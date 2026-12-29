import { decodeUTF8Deep } from "@/utils/utf8Support";
import { getStoredAuthTokens } from "@/utils/authStorage";
import { addClientLog } from "@/utils/clientLogStore";

const normalizeApiUrl = (value: string) => value.replace(/\/+$/, "");

let inFlightRefreshPromise: Promise<{ token: string; refreshToken: string } | null> | null = null;

const tryRefreshTokensOnce = async (): Promise<{ token: string; refreshToken: string } | null> => {
  if (typeof window === "undefined") {
    return null;
  }

  if (!inFlightRefreshPromise) {
    inFlightRefreshPromise = (async () => {
      try {
        const { refreshAuthSession } = await import("@/utils/authSession");
        return await refreshAuthSession();
      } catch {
        return null;
      } finally {
        inFlightRefreshPromise = null;
      }
    })();
  }

  return inFlightRefreshPromise;
};

const forwardErrorLogToServer = (
  level: "error" | "warn",
  message: string,
  route: string,
  detail: string | undefined,
  bearerToken: string | undefined
) => {
  if (typeof window === "undefined" || !bearerToken) {
    return;
  }

  void fetch(`${url}/Audit/ClientLog`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      Authorization: `Bearer ${bearerToken}`,
    },
    credentials: "include",
    body: JSON.stringify({
      level,
      source: "api",
      message,
      route,
      detail,
      timestamp: new Date().toISOString(),
    }),
  }).catch(() => undefined);
};

const sanitizeHeadersForLog = (headers: HeadersInit) => {
  const safeHeaders: Record<string, string> = {};

  Object.entries(headers as Record<string, string>).forEach(([key, value]) => {
    safeHeaders[key] =
      key.toLowerCase() === "authorization" ? "[REDACTED]" : value;
  });

  return safeHeaders;
};

const sanitizeBodyForLog = (body: RequestInit["body"]) => {
  if (!body || typeof body !== "string") {
    return body ? "[BODY_PRESENT]" : undefined;
  }

  try {
    const parsedBody = JSON.parse(body);
    if (!parsedBody || typeof parsedBody !== "object") {
      return "[BODY_PRESENT]";
    }

    const sensitiveKeys = [
      "password",
      "token",
      "refreshToken",
      "RefreshToken",
      "CaptchaToken",
    ];

    sensitiveKeys.forEach((key) => {
      if (key in parsedBody) {
        parsedBody[key] = "[REDACTED]";
      }
    });

    return parsedBody;
  } catch {
    return "[BODY_PRESENT]";
  }
};

const getDefaultApiUrl = () => {
  if (typeof window === "undefined") {
    return "http://localhost:5000/api";
  }

  const { hostname } = window.location;
  const isLocalhost = hostname === "localhost" || hostname === "127.0.0.1";

  return isLocalhost
    ? "http://localhost:5080/api"
    : "https://betaapi.fasmart.app/api";
};

export const url = normalizeApiUrl(
  process.env.NEXT_PUBLIC_API_URL || getDefaultApiUrl()
);

export async function apiFetch(
  path: string,
  options: RequestInit & {
    timeout?: number;
    ignoreCustomHeaders?: boolean;
    token?: string;
    includeCredentials?: boolean;
    suppressErrorLog?: boolean;
    skipAuthRefresh?: boolean;
  } = {}
) {
  const {
    headers,
    timeout = 30000,
    ignoreCustomHeaders = false,
    token,
    includeCredentials = true,
    suppressErrorLog = false,
    skipAuthRefresh = false,
    ...rest
  } = options;

  const clientUrl =
    typeof window !== "undefined"
      ? window.location.pathname + window.location.search
      : "";

  const resolvedToken = token || getStoredAuthTokens().token || undefined;

  const buildHeaders = (bearer?: string): HeadersInit => {
    const baseHeaders: HeadersInit = {
      accept: "application/json; charset=utf-8",
      "Content-Type": "application/json; charset=utf-8",
      "Accept-Charset": "utf-8",
      "Accept-Language": "tr-TR,tr;q=0.9",
      ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
      "X-Client-Url": clientUrl,
    };

    return ignoreCustomHeaders
      ? { ...(headers || {}) }
      : { ...baseHeaders, ...(headers || {}) };
  };

  const mergedHeaders = buildHeaders(resolvedToken);

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const fullUrl = `${url}${normalizedPath}`;

  const executeFetch = async (reqHeaders: HeadersInit) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      const timeoutMsg = `API Timeout: ${fullUrl} (${timeout}ms suresini asti)`;
      console.error(timeoutMsg);
      controller.abort("timeout");
    }, timeout);

    try {
      const response = await fetch(fullUrl, {
        ...rest,
        headers: reqHeaders,
        signal: controller.signal,
        credentials: includeCredentials ? "include" : "omit",
      });
      return { response, timedOut: false };
    } catch (error: any) {
      const isTimeout =
        error?.name === "AbortError" && controller.signal.reason === "timeout";
      throw Object.assign(error || new Error("Fetch hatasi"), {
        __isTimeout: isTimeout,
      });
    } finally {
      clearTimeout(timeoutId);
    }
  };

  try {
    const requestStartTime = Date.now();
    console.log(`[API Istek] ${fullUrl}`, {
      method: rest.method || "GET",
      credentials: includeCredentials ? "include" : "omit",
      headers: sanitizeHeadersForLog(mergedHeaders),
      body: sanitizeBodyForLog(rest.body),
    });

    let { response } = await executeFetch(mergedHeaders);

    if (
      response.status === 401 &&
      !skipAuthRefresh &&
      !normalizedPath.startsWith("/Auth/") &&
      !ignoreCustomHeaders
    ) {
      const refreshed = await tryRefreshTokensOnce();
      if (refreshed?.token) {
        ({ response } = await executeFetch(buildHeaders(refreshed.token)));
      }
    }

    const originalJson = response.json.bind(response);
    (response as Response & { json: () => Promise<unknown> }).json = async () => {
      const data = await originalJson();
      return decodeUTF8Deep(data);
    };

    const duration = Date.now() - requestStartTime;
    console.log(`[API Yanit] ${fullUrl} (${duration}ms)`, {
      status: response.status,
      statusText: response.statusText,
    });

    if (
      !suppressErrorLog &&
      !normalizedPath.includes("/Audit/ClientLog") &&
      response.status >= 400
    ) {
      const level = response.status >= 500 ? "error" : "warn";
      const msg = `${rest.method || "GET"} ${normalizedPath} -> HTTP ${response.status} ${response.statusText || ""}`.trim();
      const detail = `Süre: ${duration}ms | Rota: ${clientUrl || "-"}`;
      addClientLog({
        level,
        source: "api",
        message: msg,
        requestPath: normalizedPath,
        statusCode: response.status,
        detail,
      });
      if (level === "error") {
        forwardErrorLogToServer(
          level,
          msg,
          clientUrl || "/",
          detail,
          resolvedToken
        );
      }
    }

    return response;
  } catch (error: any) {
    const isTimeout = Boolean(error?.__isTimeout);
    if (error?.name === "AbortError") {
      if (!suppressErrorLog) {
        console.warn(
          `[API Hata] ${fullUrl} -> ${isTimeout ? "TIMED OUT" : "CANCELLED"}`
        );
      }
    } else if (!suppressErrorLog) {
      console.error(`[API Hata] (${fullUrl}):`, error);
    }

    if (
      !suppressErrorLog &&
      !normalizedPath.includes("/Audit/ClientLog") &&
      (isTimeout || error?.name !== "AbortError")
    ) {
      const msg = isTimeout
        ? `API Zaman Aşımı: ${normalizedPath} (${timeout}ms)`
        : `Ağ/İstek Hatası: ${normalizedPath} (${error?.message || "Bilinmeyen hata"})`;
      addClientLog({
        level: "error",
        source: isTimeout ? "network" : "api",
        message: msg,
        requestPath: normalizedPath,
        detail: error?.stack || error?.message,
      });
      forwardErrorLogToServer(
        "error",
        msg,
        clientUrl || "/",
        error?.message,
        resolvedToken
      );
    }

    throw error;
  }
}
