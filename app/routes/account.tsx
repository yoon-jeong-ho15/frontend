import { useEffect, useState } from "react";
import { BellRing, LogIn, LogOut, Star } from "lucide-react";
import { Link } from "react-router";
import type { Route } from "./+types/account";
import { LoginDialog } from "~/components/auth/LoginDialog";
import { LoadingState, PageHeading, Panel } from "~/components/dashboard/shared";
import { useWatchlist } from "~/hooks/useWatchlist";
import { fetchEmailEnabled, setEmailEnabled } from "~/lib/alerts";
import { signOut, useAuth } from "~/lib/auth";

export function meta({}: Route.MetaArgs) {
  return [{ title: "계정과 알림 · NPS today" }, { name: "robots", content: "noindex" }];
}

function providerLabel(provider: unknown) {
  return provider === "google" ? "Google 계정으로" : "이메일 링크로";
}

export default function AccountRoute() {
  const { ready, user } = useAuth();
  const { ids, syncing, error: watchlistError } = useWatchlist();
  const [loginOpen, setLoginOpen] = useState(false);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setEnabled(null);
    // The account's settings row is created on sign-in; wait for that before reading it.
    if (syncing) return;
    fetchEmailEnabled()
      .then((value) => active && setEnabled(value))
      .catch(() => active && setError("알림 설정을 불러오지 못했어요."));
    return () => {
      active = false;
    };
  }, [user, syncing]);

  async function toggle() {
    if (enabled === null) return;
    const next = !enabled;
    setSaving(true);
    setError(null);
    setEnabled(next);
    try {
      await setEmailEnabled(next);
    } catch {
      setEnabled(!next);
      setError("알림 설정을 저장하지 못했어요. 잠시 후 다시 시도해주세요.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="dashboard-page account-page">
      <PageHeading
        eyebrow="MY ACCOUNT"
        title="계정과 알림"
        description="관심 종목을 계정에 저장하고, 매일 장 마감 후 연기금 수급 요약을 이메일로 받아보세요."
      />
      {!ready ? (
        <LoadingState />
      ) : !user ? (
        <Panel title="로그인이 필요해요" description="Google 계정이나 이메일 링크로 로그인할 수 있어요. 비밀번호는 필요 없어요.">
          <div className="account-actions">
            <button type="button" className="button button-primary" onClick={() => setLoginOpen(true)}>
              <LogIn size={15} /> 로그인
            </button>
          </div>
          {loginOpen && <LoginDialog onClose={() => setLoginOpen(false)} />}
        </Panel>
      ) : (
        <>
          <Panel title="이메일 알림" description="거래일마다 18:30 수집이 끝나면 관심 종목의 연기금 순매수, 연속 매매, 20일 흐름 변화를 보내드려요.">
            <div className="account-row">
              <span className="account-row-icon"><BellRing size={18} /></span>
              <div>
                <strong>매일 관심 종목 요약 받기</strong>
                <p>{user.email}로 보내요. {ids.length ? `관심 종목 ${ids.length}개` : "관심 종목이 없으면 보내지 않아요"}.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={enabled ?? false}
                aria-label="매일 관심 종목 요약 이메일"
                className="switch"
                disabled={enabled === null || saving}
                onClick={toggle}
              >
                <span />
              </button>
            </div>
            {error && <p className="login-error" role="alert">{error}</p>}
          </Panel>
          <Panel title="관심 종목" description="별표로 담은 종목은 계정에 저장돼 다른 기기에서도 보여요.">
            <div className="account-row">
              <span className="account-row-icon"><Star size={18} /></span>
              <div>
                <strong>{syncing ? "계정에서 불러오는 중..." : `${ids.length}개 종목`}</strong>
                {watchlistError && <p role="alert">{watchlistError}</p>}
              </div>
              <Link className="button button-secondary" to="/company?view=watchlist">관심 종목 보기</Link>
            </div>
          </Panel>
          <Panel title="로그인 정보" description={`${providerLabel(user.app_metadata?.provider)} 로그인했어요.`}>
            <div className="account-row">
              <div>
                <strong>{user.email}</strong>
              </div>
              <button type="button" className="button button-secondary" onClick={() => void signOut()}>
                <LogOut size={15} /> 로그아웃
              </button>
            </div>
          </Panel>
        </>
      )}
    </main>
  );
}
