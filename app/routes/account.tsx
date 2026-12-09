import { useState } from "react";
import { LogIn, LogOut, Star } from "lucide-react";
import { Link } from "react-router";
import type { Route } from "./+types/account";
import { LoginDialog } from "~/components/auth/LoginDialog";
import { LoadingState, PageHeading, Panel } from "~/components/dashboard/shared";
import { useWatchlist } from "~/hooks/useWatchlist";
import { signOut, useAuth } from "~/lib/auth";

export function meta({}: Route.MetaArgs) {
  return [{ title: "내 계정 · NPS today" }, { name: "robots", content: "noindex" }];
}

export default function AccountRoute() {
  const { ready, user } = useAuth();
  const { ids, syncing, error: watchlistError } = useWatchlist();
  const [loginOpen, setLoginOpen] = useState(false);

  return (
    <main className="dashboard-page account-page">
      <PageHeading
        eyebrow="MY ACCOUNT"
        title="내 계정"
        description="Google 계정으로 로그인하면 관심 종목이 계정에 저장돼 다른 기기와 브라우저에서도 그대로 보여요."
      />
      {!ready ? (
        <LoadingState />
      ) : !user ? (
        <Panel title="로그인이 필요해요" description="Google 계정으로 로그인할 수 있어요. 따로 가입하거나 비밀번호를 만들 필요는 없어요.">
          <div className="account-actions">
            <button type="button" className="button button-primary" onClick={() => setLoginOpen(true)}>
              <LogIn size={15} /> 로그인
            </button>
          </div>
          {loginOpen && <LoginDialog onClose={() => setLoginOpen(false)} />}
        </Panel>
      ) : (
        <>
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
          <Panel title="로그인 정보" description="Google 계정으로 로그인했어요.">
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
