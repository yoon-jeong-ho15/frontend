import { useState } from "react";
import { BellOff } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import type { Route } from "./+types/alerts-unsubscribe";
import { PageHeading, Panel } from "~/components/dashboard/shared";
import { isUnsubscribeToken, unsubscribe } from "~/lib/alerts";

export function meta({}: Route.MetaArgs) {
  return [{ title: "이메일 알림 끄기 · NPS today" }, { name: "robots", content: "noindex" }];
}

export default function UnsubscribeRoute() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState<"idle" | "working" | "done" | "unknown" | "error">("idle");

  // A button, not an automatic request: mail scanners that open links must not unsubscribe anyone.
  async function confirm() {
    if (!isUnsubscribeToken(token)) return;
    setStatus("working");
    try {
      setStatus((await unsubscribe(token)) ? "done" : "unknown");
    } catch {
      setStatus("error");
    }
  }

  const valid = isUnsubscribeToken(token);
  return (
    <main className="dashboard-page account-page">
      <PageHeading eyebrow="EMAIL" title="이메일 알림 끄기" description="관심 종목 데일리 이메일 수신을 멈춥니다. 관심 종목과 계정은 그대로 남아요." />
      <Panel title={status === "done" ? "알림을 껐어요" : "알림을 끌까요?"}>
        {!valid ? (
          <p className="account-message" role="alert">링크가 올바르지 않아요. 메일의 링크를 다시 눌러주시거나, 로그인 후 계정 페이지에서 알림을 꺼주세요.</p>
        ) : status === "done" ? (
          <p className="account-message" role="status">더 이상 데일리 이메일을 보내지 않아요. 계정 페이지에서 언제든 다시 켤 수 있어요.</p>
        ) : status === "unknown" ? (
          <p className="account-message" role="alert">이 링크에 해당하는 알림을 찾지 못했어요. 로그인 후 계정 페이지에서 확인해주세요.</p>
        ) : (
          <>
            {status === "error" && <p className="login-error" role="alert">요청을 처리하지 못했어요. 잠시 후 다시 시도해주세요.</p>}
            <div className="account-actions">
              <button type="button" className="button button-primary" onClick={confirm} disabled={status === "working"}>
                <BellOff size={15} /> {status === "working" ? "처리하는 중..." : "이메일 알림 끄기"}
              </button>
            </div>
          </>
        )}
        <div className="account-actions">
          <Link className="text-link" to="/account">계정과 알림 설정으로 이동</Link>
        </div>
      </Panel>
    </main>
  );
}
