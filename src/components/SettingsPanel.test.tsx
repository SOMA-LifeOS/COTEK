import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultDeadlineSettings } from "../features/deadline-notifications/deadlineStorage";
import { SomaAccess } from "../features/soma/access";
import { SettingsPanel } from "./SettingsPanel";
import { HeaderBar } from "./HeaderBar";

const edition = vi.hoisted(() => ({ personal: false }));
vi.mock("../app/edition", () => ({
  get isPersonal() { return edition.personal; },
  editionName: "COTEK",
  somaCloudEnabled: true,
  somaLocalEnabled: false,
}));
vi.mock("./settings/GitHubSettingsSection", () => ({ GitHubSettingsSection: () => null }));

const noOp = async () => {};
function renderSettings(login?: string) {
  const manage = vi.fn();
  const open = vi.fn();
  const panel = (
    <SettingsPanel activeDevices={[]} currentDeviceId={null} autostartEnabled={false}
      autostartSupported={false} themeMode="system" quickCaptureShortcutPreference=""
      quickCaptureShortcutStatus={{ registered: false, shortcut: "", supported: false, error: null }}
      onRefreshQuickCaptureShortcutStatus={noOp} onToggleAutostart={noOp}
      onChangeThemeMode={vi.fn()} onRefreshGitHubStatus={noOp} onSaveQuickCaptureShortcutPreference={vi.fn()}
      deadlineNotifications={{ status: { permission: "unsupported", exactGranted: false, count: 0, error: null },
        settings: defaultDeadlineSettings, busy: false, blocked: false, error: null, enabled: false,
        setEnabled: noOp, setTime: vi.fn(), openExactSettings: noOp }}
      knowledgeVault={{ config: { supported: false, vaultPath: null }, isLoading: false, isReconciling: false,
        missingDocumentIds: [], error: null, savePath: noOp, choosePath: noOp, reconcile: noOp }} />
  );
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(login === undefined ? panel : (
      <SomaAccess.Provider value={{ login, manage, open, detail: login || "아이디 없이 사용 중" }}>
        <HeaderBar activeView="settings" device={null} saveState="saved"
          syncStatus={{ mode: "local-only", label: "", detail: "", isOnline: true, lastSyncedAt: null, isConfigured: false }} />
        {panel}
      </SomaAccess.Provider>
    ));
  });
  return { renderer, manage, open };
}

afterEach(() => { vi.unstubAllGlobals(); });

it.each(["android", "ios"])("shows one local save status without exposing a generated name on %s", target => {
  vi.stubGlobal("window", { __TAURI_INTERNALS__: {}, __PERSONAL_OS_TARGET__: target });
  const device = { id: "test-device", name: "Linux armv8l 0000", lastSeenAt: "2026-08-01" };
  const local = { mode: "local-only" as const, label: "", detail: "", isOnline: true, lastSyncedAt: null, isConfigured: false };
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(<HeaderBar activeView="home" device={device} saveState="saved" syncStatus={local} />);
  });
  const output = JSON.stringify(renderer.toJSON());
  expect(output).toContain("이 기기에 자동 저장됨");
  expect(output).not.toMatch(/Linux armv8l|로컬 저장|grid-cols-3/);
  expect(renderer.root.findAllByProps({ role: "status" })).toHaveLength(1);
  act(() => renderer.update(<HeaderBar activeView="home" device={device} saveState="error"
    syncStatus={{ ...local, mode: "offline" }} />));
  expect(JSON.stringify(renderer.toJSON())).toContain("이 기기에 저장하지 못했습니다");
  expect(JSON.stringify(renderer.toJSON())).toContain("오프라인");
  expect(device.name).toBe("Linux armv8l 0000");
  act(() => renderer.unmount());
});

describe.each([true, false])("hosted account settings (personal=%s)", personal => {
  it.each(["", "sample-user"])("puts a single account entry first on Android (%s)", login => {
    edition.personal = personal;
    vi.stubGlobal("window", { __TAURI_INTERNALS__: {}, __PERSONAL_OS_TARGET__: "android" });
    const { renderer, manage, open } = renderSettings(login);
    const text = JSON.stringify(renderer.toJSON());
    const [first] = renderer.root.findAllByType("button");
    expect(renderer.root.findAllByProps({ "data-soma-open": "" })).toHaveLength(1);
    expect(renderer.root.findByType("header").findAllByType("button")).toHaveLength(0);
    expect(first.props["aria-haspopup"]).toBe("dialog");
    expect(first.findByProps({ children: login ? "SOMA 계정 관리" : "SOMA 로그인" })).toBeDefined();
    expect(text).not.toMatch(/Supabase|SOMA ID|활성 기기|자동 실행|수동 동기화/);
    expect(renderer.root.findAllByType("input").some(input => ["url", "email", "password"].includes(input.props.type))).toBe(false);
    act(() => first.props.onClick());
    expect(manage).toHaveBeenCalledOnce();
    expect(open).not.toHaveBeenCalled();
    act(() => renderer.unmount());
  });

  it("keeps the browser preview local without an alternative sign-in form", () => {
    edition.personal = personal;
    const { renderer } = renderSettings();
    const text = JSON.stringify(renderer.toJSON());
    expect(text).toContain("앱을 열어 주세요");
    expect(text).not.toMatch(/Supabase|SOMA ID|테스트 계정|데이터 편집기/);
    act(() => renderer.unmount());
  });
});
