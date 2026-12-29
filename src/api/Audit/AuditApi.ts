import { apiFetch, url } from "@/api/apiBase";

export interface UserActionDto {
  id: number;
  userId: number;
  userName?: string;
  httpMethod?: string;
  path?: string;
  controllerName?: string;
  actionName?: string;
  statusCode: number;
  isError: boolean;
  errorMessage?: string;
  exceptionType?: string;
  queryString?: string;
  createdAt: string;
  clientUrl?: string;
  title?: string;
  subtitle?: string;
  friendlyTitle?: string;
  friendlyMessage?: string;
  denetlenenId?: number | null;
  denetlenenUnvani?: string | null;
  yil?: number | null;
}

export interface GetAdminRecentActionsParams {
  userId?: number;
  denetlenenId?: number;
  yil?: number;
  onlyErrors?: boolean;
  count?: number;
}

export async function getAdminRecentActions(
  params: GetAdminRecentActionsParams = {},
  token?: string
): Promise<UserActionDto[]> {
  const queryParams = new URLSearchParams();
  if (params.userId && params.userId > 0) queryParams.set("userId", params.userId.toString());
  if (params.denetlenenId && params.denetlenenId > 0) queryParams.set("denetlenenId", params.denetlenenId.toString());
  if (params.yil && params.yil > 0) queryParams.set("yil", params.yil.toString());
  if (params.onlyErrors !== undefined) queryParams.set("onlyErrors", params.onlyErrors.toString());
  queryParams.set("count", (params.count || 150).toString());

  const response = await apiFetch(`/Audit/AdminRecentActions?${queryParams.toString()}`, {
    method: "GET",
    token,
    cache: "no-store",
    headers: { accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error("Sistem işlem logları alınırken hata oluştu.");
  }

  return (await response.json()) as UserActionDto[];
}

export interface ServerLogFileDto {
  name: string;
  sizeBytes: number;
  lastModifiedUtc: string;
}

export async function fetchServerLogFiles(
  token?: string
): Promise<ServerLogFileDto[]> {
  const response = await apiFetch("/Audit/ServerLogFiles", {
    method: "GET",
    token,
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      errorText?.trim() || `Sunucu log dosyaları listelenemedi (HTTP ${response.status})`
    );
  }

  return (await response.json()) as ServerLogFileDto[];
}

export async function fetchServerLogText(
  token?: string,
  options?: { fileName?: string; tailLines?: number }
): Promise<string> {
  const query = new URLSearchParams();
  if (options?.fileName) query.set("fileName", options.fileName);
  if (options?.tailLines && options.tailLines > 0) {
    query.set("tailLines", String(options.tailLines));
  }
  const qs = query.toString();
  const path = `/Audit/DownloadServerLog${qs ? `?${qs}` : ""}`;

  const response = await apiFetch(path, {
    method: "GET",
    headers: {
      accept: "text/plain; charset=utf-8",
    },
    token,
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    let detail = errorText?.trim();
    if (detail && detail.startsWith("{")) {
      try {
        const parsed = JSON.parse(detail);
        detail = parsed?.message || parsed?.Message || detail;
      } catch {
        // plain error fallback
      }
    }
    throw new Error(detail || `Sunucu logları alınamadı (HTTP ${response.status})`);
  }

  return await response.text();
}

