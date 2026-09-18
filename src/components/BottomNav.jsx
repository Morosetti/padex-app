import { Link, useLocation } from "react-router-dom";
import { Trophy, CircleUserRound } from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "Ligas", icon: Trophy, isActive: (path) => path === "/" || path.startsWith("/l/") },
  { to: "/perfil", label: "Perfil", icon: CircleUserRound, isActive: (path) => path.startsWith("/perfil") },
];

export default function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav className="bottom-nav" aria-label="Navegação principal">
      {NAV_ITEMS.map(({ to, label, icon: Icon, isActive }) => {
        const active = isActive(pathname);
        return (
          <Link
            key={to}
            to={to}
            className={"bottom-nav-item" + (active ? " active" : "")}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="bottom-nav-icon" size={22} strokeWidth={active ? 2.25 : 1.75} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
