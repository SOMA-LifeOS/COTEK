import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SomaAccountSection } from "../../components/settings/SomaAccountSection";
import { ConnectedHost } from "./SomaHost";
import * as native from "./native";

vi.mock("./native", () => ({
  profile: vi.fn(), transport: vi.fn(), logout: vi.fn(), options: vi.fn(),
}));

const profile = {
  account: "owner-a", login: "soma-user", nonce: "session-a", expires: "2099-01-01T00:00:00Z",
};

describe("SOMA settings entry", () => {
  let screen: ReactTestRenderer;
  const setting = () => screen.root.findByProps({ "aria-haspopup": "dialog" });
  const button = (label: string) => {
    const found = screen.root.findAllByType("button").find(node =>
      node.children.filter(c => typeof c === "string").join("").trim() === label);
    if (!found) throw new Error("Missing button " + label);
    return found;
  };
  const click = async (label: string) => {
    await act(async () => { button(label).props.onClick(); });
  };
  const manage = async () => {
    await act(async () => { setting().props.onClick(); });
    expect(screen.root.findByType("h1").children).toEqual(["계정 관리"]);
  };
  async function mount() {
    await act(async () => {
      screen = create(<ConnectedHost><SomaAccountSection /></ConnectedHost>);
    });
  }
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("window", { setInterval, clearInterval, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal("document", { visibilityState: "visible", activeElement: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal("HTMLElement", class {});
    vi.mocked(native.profile).mockResolvedValue(profile);
    vi.mocked(native.options).mockResolvedValue({ invite: true, email: false });
    vi.mocked(native.transport).mockReturnValue({
      load: async () => null,
      pull: async cursor => ({ cursor, changes: [], more: false }),
      persist: vi.fn(), push: vi.fn(),
    });
    vi.mocked(native.logout).mockResolvedValue(undefined);
  });
  afterEach(() => {
    act(() => screen?.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each([false, true])("opens management directly and signs out (all=%s)", async all => {
    await mount();
    await click("기기 기록");
    expect(setting().findByProps({ children: "SOMA 계정 관리" })).toBeDefined();
    expect(setting().findByProps({ children: "soma-user · 이메일 미등록" })).toBeDefined();
    await manage();
    await act(async () => { screen.root.findByProps({ "aria-label": "이전 화면" }).props.onClick(); });
    expect(screen.root.findAllByType("h1")).toHaveLength(0);
    expect(native.logout).not.toHaveBeenCalled();
    await manage();
    await click(all ? "모든 기기에서 로그아웃" : "이 기기에서 로그아웃");
    expect(native.logout).toHaveBeenCalledWith(profile.nonce, all);
    expect(setting().findByProps({ children: "아이디 없이 사용 중" })).toBeDefined();
    expect(JSON.stringify(screen.toJSON())).not.toContain(profile.login);
    await click("아이디 없이 사용");
    await act(async () => { setting().props.onClick(); });
    expect(screen.root.findByType("h1").children).toEqual(["SOMA 로그인"]);
  });

  it("preserves the editor and prevents logout until the draft is resolved", async () => {
    await mount();
    await click("메모 추가");
    const content = () => screen.root.findByProps({ name: "content" });
    act(() => content().props.onChange({ target: { value: "저장 전" } }));
    await click("기기 기록");
    await manage();
    expect(button("이 기기에서 로그아웃").props.disabled).toBe(true);
    expect(button("모든 기기에서 로그아웃").props.disabled).toBe(true);
    await click("편집으로 돌아가기");
    expect(content().props.value).toBe("저장 전");
    expect(native.logout).not.toHaveBeenCalled();
    await click("목록");
    await click("변경 버리기");
    await click("기기 기록");
    await click("SOMA 공간 열기");
    expect(button("메모 추가")).toBeDefined();
  });

  it("shows the login identity and disables account changes on expiry", async () => {
    vi.useFakeTimers();
    vi.mocked(native.profile).mockResolvedValue({
      ...profile, email: "user@example.test", emailVerified: true,
      expires: new Date(Date.now() + 1000).toISOString(),
    });
    await mount();
    await click("기기 기록");
    expect(setting().findByProps({ children: "soma-user · 이메일 인증 완료" })).toBeDefined();
    act(() => { vi.advanceTimersByTime(1001); });
    expect(setting().findByProps({ children: "세션 만료 · 다시 로그인해 주세요" })).toBeDefined();
    await manage();
    expect(button("이 기기에서 로그아웃").props.disabled).toBeFalsy();
    expect(screen.root.findAllByProps({ children: "모든 기기에서 로그아웃" })).toHaveLength(0);
  });
});
