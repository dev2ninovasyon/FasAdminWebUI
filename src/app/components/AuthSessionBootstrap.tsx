"use client";

import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "@/store/hooks";
import { AppState } from "@/store/store";
import { setRefreshToken, setToken, setUserData } from "@/store/user/UserSlice";
import { apiFetch } from "@/api/apiBase";
import { refreshAuthSession } from "@/utils/authSession";
import { initClientLogStore } from "@/utils/clientLogStore";
import {
  getStoredAuthTokens,
  sanitizePersistedAuthState,
  setStoredAuthTokens,
} from "@/utils/authStorage";

export default function AuthSessionBootstrap() {
  const dispatch = useDispatch();
  const user = useSelector((state: AppState) => state.userReducer);
  const cookieProbeTriedRef = useRef(false);

  useEffect(() => {
    initClientLogStore();
    sanitizePersistedAuthState();

    const storedTokens = getStoredAuthTokens();
    const effectiveToken = storedTokens.token || user.token || "";
    const effectiveRefreshToken =
      storedTokens.refreshToken || user.refreshToken || "";

    if (
      effectiveToken &&
      (effectiveToken !== storedTokens.token ||
        effectiveRefreshToken !== storedTokens.refreshToken)
    ) {
      setStoredAuthTokens(effectiveToken, effectiveRefreshToken);
    }

    if (effectiveToken !== (user.token || "")) {
      dispatch(setToken(effectiveToken));
    }

    if (effectiveRefreshToken !== (user.refreshToken || "")) {
      dispatch(setRefreshToken(effectiveRefreshToken));
    }

    if (!effectiveToken && !cookieProbeTriedRef.current) {
      cookieProbeTriedRef.current = true;
      void (async () => {
        try {
          const refreshed = await refreshAuthSession();
          if (refreshed?.token) {
            dispatch(setToken(refreshed.token));
            if (refreshed.refreshToken) {
              dispatch(setRefreshToken(refreshed.refreshToken));
            }
          }
        } catch {
          // Oturum yoksa sessizce gec
        }

        try {
          const sessionRes = await apiFetch("/Auth/session", {
            method: "GET",
            suppressErrorLog: true,
            skipAuthRefresh: true,
          });
          if (sessionRes.ok) {
            const session = (await sessionRes.json()) as any;
            if (session && (session.kullaniciId || session.yetki)) {
              dispatch(
                setUserData({
                  id: session.kullaniciId ?? user.id,
                  denetciId: session.denetciId ?? user.denetciId,
                  denetciFirmaAdi:
                    session.denetciFirmaAdi ?? user.denetciFirmaAdi,
                  kullaniciAdi: session.kullaniciAdi ?? user.kullaniciAdi,
                  unvan: session.unvan ?? user.unvan,
                  yetki: session.yetki ?? user.yetki,
                  rol: session.rol ?? user.rol,
                  claims: session.claims ?? user.claims,
                })
              );
            }
          }
        } catch {
          // Sessizce gec
        }
      })();
    }
  }, [dispatch, user.refreshToken, user.token]);

  return null;
}
