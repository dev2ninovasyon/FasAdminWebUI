"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";

interface KaydedilmemisDegisiklikGuardProps {
  dirty: boolean;
  saving?: boolean;
  onSave: () => Promise<boolean>;
}

interface PendingTarget {
  href: string;
  external: boolean;
}

export default function KaydedilmemisDegisiklikGuard({
  dirty,
  saving = false,
  onSave,
}: KaydedilmemisDegisiklikGuardProps) {
  const router = useRouter();
  const [pendingTarget, setPendingTarget] = useState<PendingTarget | null>(null);
  const bypassRef = useRef(false);

  useEffect(() => {
    if (!dirty) {
      bypassRef.current = false;
      return;
    }

    const handleDocumentClick = (event: MouseEvent) => {
      if (bypassRef.current) return;
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.hasAttribute("download")) return;
      const targetAttr = anchor.getAttribute("target");
      if (targetAttr && targetAttr !== "_self") return;

      const rawHref = anchor.getAttribute("href") ?? "";
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:") ||
        rawHref.startsWith("javascript:")
      ) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.href === window.location.href) return;

      event.preventDefault();
      event.stopPropagation();

      if (url.origin === window.location.origin) {
        setPendingTarget({
          href: `${url.pathname}${url.search}${url.hash}`,
          external: false,
        });
      } else {
        setPendingTarget({ href: url.href, external: true });
      }
    };

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (bypassRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [dirty]);

  const navigate = (target: PendingTarget) => {
    bypassRef.current = true;
    setPendingTarget(null);
    if (target.external) {
      window.location.assign(target.href);
    } else {
      router.push(target.href);
    }
  };

  const handleDiscardAndLeave = () => {
    if (!pendingTarget || saving) return;
    navigate(pendingTarget);
  };

  const handleSaveAndLeave = async () => {
    if (!pendingTarget || saving) return;
    const target = pendingTarget;
    const ok = await onSave();
    if (ok) {
      navigate(target);
    } else {
      setPendingTarget(null);
    }
  };

  return (
    <Dialog
      open={Boolean(pendingTarget)}
      onClose={() => !saving && setPendingTarget(null)}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="kaydedilmemis-degisiklik-title"
      aria-describedby="kaydedilmemis-degisiklik-desc"
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle id="kaydedilmemis-degisiklik-title">
        Kaydedilmemiş Değişiklikler
      </DialogTitle>
      <DialogContent>
        <DialogContentText id="kaydedilmemis-degisiklik-desc">
          Yaptığınız değişiklikler henüz kaydedilmedi. Sayfadan ayrılmadan önce kaydetmek
          ister misiniz?
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setPendingTarget(null)} disabled={saving}>
          Vazgeç
        </Button>
        <Button color="error" onClick={handleDiscardAndLeave} disabled={saving}>
          Kaydetmeden Çık
        </Button>
        <Button
          variant="contained"
          onClick={() => void handleSaveAndLeave()}
          disabled={saving}
        >
          {saving ? "Kaydediliyor…" : "Kaydet ve Çık"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
