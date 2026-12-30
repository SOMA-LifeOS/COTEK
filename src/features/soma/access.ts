import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import type { Profile } from "./model";
import type { WorkspaceSync } from "./sync";

export const SomaAccess = createContext<{
  login?: string;
  detail: string;
  open(): void;
  manage(): void;
} | null>(null);
export const useSoma = () => useContext(SomaAccess);

const subscribeNone = () => () => {};

// Project the native session to display text. Never put a session nonce in settings.
export function useAccountStatus(profile: Profile | null, sync: WorkspaceSync | null) {
  const phase = useSyncExternalStore(sync?.subscribe ?? subscribeNone, () => sync?.snapshot().phase);
  const expires = profile ? Date.parse(profile.expires) : undefined;
  const [expiredAt, setExpiredAt] = useState<number>();
  useEffect(() => {
    if (!expires) return;
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      const remaining = expires - Date.now();
      if (remaining <= 0) setExpiredAt(expires);
      else timer = setTimeout(check, Math.min(remaining, 2_147_483_647));
    };
    check();
    return () => clearTimeout(timer);
  }, [expires]);
  const expired = phase === "expired" || (expires !== undefined && (expires === expiredAt || expires <= Date.now()));
  const detail = !profile ? "아이디 없이 사용 중"
    : expired ? "세션 만료 · 다시 로그인해 주세요"
    : phase === "storage" ? "기기 저장소 확인 필요"
    : profile.login + " · " + (profile.emailVerified ? "이메일 인증 완료" : profile.email ? "이메일 미인증" : "이메일 미등록");
  return { expired, detail };
}
