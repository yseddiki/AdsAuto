import { AUTH0_CONFIGURED } from "@/lib/config";
import { demoLogout } from "@/app/actions";

export function LogoutButton({ className = "" }: { className?: string }) {
  if (AUTH0_CONFIGURED) {
    return (
      <a href="/auth/logout" className={className}>
        Se déconnecter
      </a>
    );
  }
  return (
    <form action={demoLogout}>
      <button type="submit" className={className}>Se déconnecter</button>
    </form>
  );
}
