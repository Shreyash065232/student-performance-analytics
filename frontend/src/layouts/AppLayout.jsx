import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ChartColumn,
  CircleHelp,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth.jsx";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/students", label: "Students", icon: Users },
  { to: "/analytics", label: "Analytics", icon: ChartColumn },
  { to: "/predictions", label: "Predictions", icon: Sparkles },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/help", label: "How it works", icon: CircleHelp },
];

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();
  return (
    <div className="flex h-full flex-col bg-board text-chalk">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <GraduationCap className="h-7 w-7" aria-hidden="true" />
        <div className="font-display leading-tight">
          <p className="text-lg font-bold">Class Compass</p>
          <p className="text-xs font-normal text-chalk/70">Student performance</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3" aria-label="Main">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? "bg-chalk text-board" : "text-chalk/85 hover:bg-board-soft"
              }`
            }
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-board-soft p-4">
        <p className="truncate text-sm font-semibold">{user?.full_name}</p>
        <p className="mb-3 text-xs text-chalk/70">Signed in as {user?.username}</p>
        <button
          onClick={logout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-chalk/85 hover:bg-board-soft"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
        </button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between bg-board px-4 py-3 text-chalk lg:hidden">
        <span className="flex items-center gap-2 font-display text-lg font-bold">
          <GraduationCap className="h-6 w-6" aria-hidden="true" /> Class Compass
        </span>
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-1.5 hover:bg-board-soft">
          <Menu className="h-6 w-6" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw]">
            <button
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 z-10 rounded-lg p-1.5 text-chalk hover:bg-board-soft"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8" key={location.pathname}>
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
