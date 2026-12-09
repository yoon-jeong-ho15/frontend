import { useState } from "react";
import { LogIn } from "lucide-react";
import { Link } from "react-router";
import { useAuth } from "~/lib/auth";
import { LoginDialog } from "./LoginDialog";

export function AccountButton() {
  const { ready, user } = useAuth();
  const [open, setOpen] = useState(false);
  if (!ready) return <span className="workspace-avatar" aria-hidden="true" />;
  if (user) {
    const initial = (user.email ?? "N").slice(0, 1).toUpperCase();
    return (
      <Link to="/account" className="workspace-avatar" title={`${user.email ?? "계정"} · 계정과 알림 설정`} aria-label="계정과 알림 설정">
        {initial}
      </Link>
    );
  }
  return (
    <>
      <button type="button" className="button button-secondary login-button" onClick={() => setOpen(true)}>
        <LogIn size={15} /> <span>로그인</span>
      </button>
      {open && <LoginDialog onClose={() => setOpen(false)} />}
    </>
  );
}
