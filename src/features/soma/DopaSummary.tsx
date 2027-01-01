import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { Profile } from "./model";

type Day = { day: string; activeMs: number };

export function readDays(response: { account: string; days: Day[] }, account: string) {
  if (response.account !== account || !Array.isArray(response.days) || response.days.length > 7 ||
    !response.days.every(row => typeof row.day === "string" && /^\d{4}-\d\d-\d\d$/.test(row.day)
      && Object.keys(row).length === 2 && Number.isInteger(row.activeMs)
      && row.activeMs > 0 && row.activeMs <= 86400000)) throw new Error("invalid");
  return response.days;
}

// Never cache this projection in the editable COTEK workspace.
export function DopaSummary({ profile }: { profile: Profile }) {
  const [days, setDays] = useState<Day[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() {
    setBusy(true);
    setStatus("확인 중…");
    setDays([]);
    try {
      const reply = await invoke<{ account: string; days: Day[] }>("soma_cloud_sync",
        { nonce: profile.nonce, operation: { action: "dopaSummary" } });
      const summary = readDays(reply, profile.account);
      setDays(summary);
      setStatus(summary.length ? "최근 7일 · 서울 기준" : "공유된 기록이 없습니다. DOPA에서 공유 설정을 확인하세요.");
    } catch {
      setStatus("요약을 불러오지 못했습니다. 연결과 로그인 상태를 확인하세요.");
    } finally {
      setBusy(false);
    }
  }
  return <section className="text-sm" aria-label="DOPA 사용 시간">
    <button type="button" className="soma-link" disabled={busy} onClick={load}>
      DOPA에서 공유한 일별 사용 시간 조회
    </button>
    <span role="status">{status}</span>
    {days.map(({ day, activeMs }) => <div key={day} className="flex justify-between gap-2">
      <time dateTime={day}>{day}</time>
      <span>{activeMs < 60000 ? "1분 미만" : Math.floor(activeMs / 3600000) + "시간 " + Math.floor(activeMs / 60000) % 60 + "분"}</span>
    </div>)}
  </section>;
}
