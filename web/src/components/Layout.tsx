import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Suspense } from "react";
import { useAuth } from "../lib/store";
import { IconTimer, IconChart, IconTarget, IconBook, IconEyeOff, IconSettings, IconLogout } from "./Icons";
import { useUI } from "../lib/ui";

const NAV: { to: string; label: string; short?: string; icon: typeof IconTimer; end?: boolean }[] = [
  { to: "/", label: "Timer", icon: IconTimer, end: true },
  { to: "/stats", label: "Stats", icon: IconChart },
  { to: "/learn", label: "Learn", icon: IconBook },
  { to: "/trainer", label: "Trainer", icon: IconTarget },
  { to: "/bld", label: "Blindfolded", short: "BLD", icon: IconEyeOff },
  { to: "/settings", label: "Settings", icon: IconSettings },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const focus = useUI((s) => s.focus);
  const toast = useUI((s) => s.toast);
  const loc = useLocation();

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.end}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors ${
              isActive ? "bg-accent/15 text-white" : "text-muted hover:text-text hover:bg-panel2"
            }`
          }
        >
          {({ isActive }) => (
            <>
              <n.icon className={isActive ? "text-accent" : ""} />
              <span className="font-medium">{n.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="h-full flex">
      <aside
        className={`hidden md:flex flex-col w-56 shrink-0 border-r border-line bg-panel/60 p-3 transition-opacity duration-200 ${
          focus ? "opacity-0 pointer-events-none" : ""
        }`}
      >
        <div className="flex items-center gap-2 px-2 py-3 mb-3">
          <img src="/favicon.svg" className="w-7 h-7" alt="" />
          <span className="text-lg font-bold tracking-tight">Scrambl</span>
        </div>
        {nav}
        <div className="mt-auto flex items-center justify-between px-2 pt-3 border-t border-line">
          <div className="text-sm truncate">
            <div className="text-muted text-xs">Signed in as</div>
            <div className="font-medium truncate">{user?.username}</div>
          </div>
          <button className="btn btn-ghost btn-sm" title="Log out" onClick={logout}>
            <IconLogout size={16} />
          </button>
        </div>
      </aside>

      {/* phones: tab bar along the bottom, within thumb reach */}
      <nav
        className={`md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-line bg-bg/95 backdrop-blur pb-[env(safe-area-inset-bottom)] transition-opacity ${focus ? "opacity-0 pointer-events-none" : ""}`}
      >
        <div className="grid grid-cols-6 h-14">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) => `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${isActive ? "text-accent" : "text-muted"}`}
            >
              <n.icon size={20} />
              <span>{n.short ?? n.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      {toast && (
        <div className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-5 left-1/2 -translate-x-1/2 z-[60] card px-4 py-2 text-sm shadow-xl fade-in">{toast}</div>
      )}
      <main key={loc.pathname.split("/")[1]} className={`flex-1 min-w-0 h-full overflow-auto overscroll-contain md:pb-0 ${focus ? "" : "pb-[calc(3.5rem+env(safe-area-inset-bottom))]"} pt-[env(safe-area-inset-top)] md:pt-0`}>
        <Suspense fallback={<div className="p-6 text-muted animate-pulse">Loading…</div>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
