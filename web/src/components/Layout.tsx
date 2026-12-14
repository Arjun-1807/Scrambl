import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Suspense, useState } from "react";
import { useAuth, useSettings } from "../lib/store";
import Onboarding from "./Onboarding";
import { IconHome, IconTimer, IconChart, IconTarget, IconBook, IconEyeOff, IconSettings, IconLogout, IconMenu, IconX } from "./Icons";
import { useUI } from "../lib/ui";

const NAV = [
  { to: "/home", label: "Home", icon: IconHome, simple: true },
  { to: "/learn", label: "Learn", icon: IconBook, simple: true },
  { to: "/timer", label: "Timer", icon: IconTimer, simple: true },
  { to: "/stats", label: "Stats", icon: IconChart, simple: false },
  { to: "/trainer", label: "Trainer", icon: IconTarget, simple: true },
  { to: "/bld", label: "Blindfolded", icon: IconEyeOff, simple: false },
  { to: "/settings", label: "Settings", icon: IconSettings, simple: true },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const [settings, setSettings] = useSettings();
  const focus = useUI((s) => s.focus);
  const toast = useUI((s) => s.toast);
  const [open, setOpen] = useState(false);
  const loc = useLocation();

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.filter((n) => !settings.simpleMode || n.simple).map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          onClick={() => setOpen(false)}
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
      <button
        className="mt-3 mx-1 text-left text-[11px] text-muted hover:text-text px-2 py-1.5 rounded-lg border border-dashed border-line"
        onClick={() => setSettings({ simpleMode: !settings.simpleMode })}
        title={settings.simpleMode ? "Show stats, blindfolded and advanced tools" : "Hide advanced tools for a calmer layout"}
      >
        {settings.simpleMode ? "✨ Simple mode · show everything" : "Switch to simple mode"}
      </button>
    </nav>
  );

  return (
    <div className="h-full flex">
      {settings.level === "" && <Onboarding />}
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

      {/* mobile top bar */}
      <div className={`md:hidden fixed top-0 inset-x-0 z-30 flex items-center justify-between px-3 h-12 border-b border-line bg-bg/90 backdrop-blur ${focus ? "opacity-0 pointer-events-none" : ""}`}>
        <div className="flex items-center gap-2">
          <img src="/favicon.svg" className="w-6 h-6" alt="" />
          <span className="font-bold">Scrambl</span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => setOpen(!open)}>
          {open ? <IconX /> : <IconMenu />}
        </button>
      </div>
      {open && (
        <div className="md:hidden fixed inset-0 z-20 bg-bg/95 pt-14 px-4" onClick={() => setOpen(false)}>
          {nav}
          <button className="btn mt-4 w-full" onClick={logout}>
            <IconLogout size={16} /> Log out
          </button>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] card px-4 py-2 text-sm shadow-xl fade-in">{toast}</div>
      )}
      <main key={loc.pathname.split("/")[1]} className="flex-1 min-w-0 h-full overflow-auto pt-12 md:pt-0">
        <Suspense fallback={<div className="p-6 text-muted animate-pulse">Loading…</div>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
