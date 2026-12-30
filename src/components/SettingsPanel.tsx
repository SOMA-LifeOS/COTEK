import { isPersonal, somaLocalEnabled } from "../app/edition";
import { SomaAccountSection } from "./settings/SomaAccountSection";
import { Settings } from "lucide-react";
import type { ThemeMode } from "../app/useThemeMode";
import type { DesktopQuickCaptureShortcutStatus } from "@personal-os/platform/desktop/quickCapture";
import { getPlatformCapabilities } from "@personal-os/platform/capabilities";
import type { Device } from "../types";
import { ActiveDevicesSettingsSection } from "./settings/ActiveDevicesSettingsSection";
import { AppearanceSettingsSection } from "./settings/AppearanceSettingsSection";
import { DesktopIntegrationSettingsSection } from "./settings/DesktopIntegrationSettingsSection";
import { GitHubSettingsSection } from "./settings/GitHubSettingsSection";
import { DbEditorLauncher } from "../features/db-editor/DbEditorLauncher";
import type { KnowledgeVaultRuntime } from "../features/knowledge-vault/useKnowledgeVaultRuntime";
import { KnowledgeVaultSettingsSection } from "./settings/KnowledgeVaultSettingsSection";
import { DeadlineNotificationSettingsSection } from "./settings/DeadlineNotificationSettingsSection";
import type { DeadlineNotificationsRuntime } from "../features/deadline-notifications/useDeadlineNotifications";

interface SettingsPanelProps {
  iosNavigation?: { resumeLastScreen: boolean; setResumeLastScreen: (enabled: boolean) => void };
  activeDevices: Device[];
  autostartEnabled: boolean;
  autostartSupported: boolean;
  currentDeviceId: string | null;
  themeMode: ThemeMode;
  quickCaptureShortcutPreference: string;
  quickCaptureShortcutStatus: DesktopQuickCaptureShortcutStatus;
  onChangeThemeMode: (themeMode: ThemeMode) => void;
  onRefreshGitHubStatus: () => Promise<void>;
  onRefreshQuickCaptureShortcutStatus: () => Promise<void>;
  onSaveQuickCaptureShortcutPreference: (shortcut: string) => void;
  onToggleAutostart: (enabled: boolean) => Promise<void>;
  knowledgeVault: KnowledgeVaultRuntime;
  deadlineNotifications: DeadlineNotificationsRuntime;
}

export function SettingsPanel({
  iosNavigation,
  activeDevices,
  autostartEnabled,
  autostartSupported,
  currentDeviceId,
  themeMode,
  quickCaptureShortcutPreference,
  quickCaptureShortcutStatus,
  onChangeThemeMode,
  onRefreshGitHubStatus,
  onRefreshQuickCaptureShortcutStatus,
  onSaveQuickCaptureShortcutPreference,
  onToggleAutostart,
  knowledgeVault,
  deadlineNotifications,
}: SettingsPanelProps) {
  return (
    <section className="os-settings flex h-full min-h-0 flex-col overflow-hidden rounded-md border border-slate-300 bg-white dark:border-neutral-800 dark:bg-black">
      <div className="os-settings-heading flex h-11 shrink-0 items-center gap-2 border-b border-slate-200 px-3 text-sm font-semibold text-slate-900 dark:text-neutral-100">
        <Settings
          className="h-4 w-4 text-slate-600 dark:text-neutral-300"
          aria-hidden="true"
        />
        <span>설정</span>
      </div>
      <div className="os-settings-groups min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        <SomaAccountSection />
        <AppearanceSettingsSection
          themeMode={themeMode}
          onChangeThemeMode={onChangeThemeMode}
        />
        <DeadlineNotificationSettingsSection notifications={deadlineNotifications} />
        {isPersonal && iosNavigation && <KnowledgeVaultSettingsSection vault={knowledgeVault} />}
        {iosNavigation && (
          <section className="rounded-md border border-slate-200 bg-white p-3 dark:border-neutral-800 dark:bg-black">
            <h2 className="text-sm font-semibold">iPhone에서 앱 열기</h2>
            <label className="flex min-h-11 items-center justify-between gap-3 text-sm">
              마지막 화면으로 다시 열기
              <input type="checkbox" role="switch" checked={iosNavigation.resumeLastScreen}
                onChange={event => iosNavigation.setResumeLastScreen(event.currentTarget.checked)} />
            </label>
            <p className="text-xs text-slate-600 dark:text-neutral-400">앱을 다시 실행하면 마지막 탭과 기록 메뉴를 엽니다. 홈 화면에서 앱 아이콘을 길게 누르면 빠른 입력과 오늘 기록을 바로 열 수 있습니다.</p>
          </section>
        )}
        {getPlatformCapabilities().isTauriDesktop && <DesktopIntegrationSettingsSection
          autostartEnabled={autostartEnabled}
          autostartSupported={autostartSupported}
          quickCaptureShortcutPreference={quickCaptureShortcutPreference}
          quickCaptureShortcutStatus={quickCaptureShortcutStatus}
          onRefreshQuickCaptureShortcutStatus={
            onRefreshQuickCaptureShortcutStatus
          }
          onSaveQuickCaptureShortcutPreference={
            onSaveQuickCaptureShortcutPreference
          }
          onToggleAutostart={onToggleAutostart}
        />}
        {isPersonal && <>
        {somaLocalEnabled && <ActiveDevicesSettingsSection
          activeDevices={activeDevices}
          currentDeviceId={currentDeviceId}
        />}
        <details className="rounded-md border border-slate-200 px-3 dark:border-neutral-800">
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">
            고급 설정 · GitHub 연결{!iosNavigation && " · 지식 저장소"}{somaLocalEnabled && " · 데이터베이스"}
          </summary>
          <div className="space-y-3 pb-3">
            <GitHubSettingsSection onRefreshGitHubStatus={onRefreshGitHubStatus} />
            {!iosNavigation && <KnowledgeVaultSettingsSection vault={knowledgeVault} />}
            {somaLocalEnabled && <DbEditorLauncher />}
          </div>
        </details>
        </>}
      </div>
    </section>
  );
}
