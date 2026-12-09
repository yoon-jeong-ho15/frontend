import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { signInWithGoogle } from "~/lib/auth";

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function LoginDialog({ onClose, reason }: { onClose: () => void; reason?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  async function google() {
    setRedirecting(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch {
      setRedirecting(false);
      setError("Google 로그인을 시작하지 못했어요. 잠시 후 다시 시도해주세요.");
    }
  }

  return (
    <dialog
      ref={dialog}
      className="search-dialog login-dialog"
      aria-labelledby="login-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="login-dialog-body">
        <div className="login-dialog-head">
          <h2 id="login-title">로그인</h2>
          <button type="button" className="icon-button" aria-label="로그인 닫기" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <p className="login-dialog-lead">
          {reason ?? "로그인하면 관심 종목이 계정에 저장되고, 매일 장 마감 후 관심 종목의 연기금 수급을 Google 계정 이메일로 받아볼 수 있어요."}
        </p>
        <button type="button" className="button button-secondary login-google" onClick={google} disabled={redirecting}>
          <GoogleMark /> {redirecting ? "Google로 이동하는 중..." : "Google 계정으로 계속하기"}
        </button>
        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </dialog>
  );
}
