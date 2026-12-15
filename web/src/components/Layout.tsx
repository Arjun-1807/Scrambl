import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Loader } from "./CubeLoader";
import { Suspense } from "react";
import { useAuth } from "../lib/store";
import { IconTimer, IconChart, IconTarget, IconBook, IconEyeOff, IconSettings, IconLogout } from "./Icons";
import { useUI } from "../lib/ui";
import { useActivity } from "../lib/activity";
import { Flame } from "../course/widgets";

const NAV: { to: string; label: string; short?: string; icon: typeof IconTimer; end?: boolean }[] = [
  { to: "/", label: "Timer", icon: IconTimer, end: true },
  { to: "/stats", label: "Stats", icon: IconChart },
  { to: "/learn", label: "Learn", icon: IconBook },
  { to: "/trainer", label: "Trainer", icon: IconTarget },
  { to: "/bld", label: "Blindfolded", short: "BLD", icon: IconEyeOff },
  { to: "/settings", label: "Settings", icon: IconSettings },
];

/** Days in a row, from lessons and practice. Links to the course. */
function StreakBadge() {
  const { streak } = useActivity();
  if (!streak.count) return null;
  return (
    <NavLink to="/learn" title={streak.today ? `${streak.count}-day streak` : "Practise today to keep your streak"} className="flex items-center gap-1 text-[13px] font-semibold num px-1.5 h-7 rounded-md hover:bg-panel2">
      <Flame on={streak.today} size={15} />
      {streak.count}
    </NavLink>
  );
}

/** Wordmark: a cube face (one sticker lit in the accent) and the name. */
export function Wordmark({ size = 17 }: { size?: number }) {
  const cells = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => ({ x: 3 + c * 6, y: 3 + r * 6, on: r === 0 && c === 0 })));
  return (
    <div className="flex items-center gap-2 select-none">
      <svg width={size + 5} height={size + 5} viewBox="0 0 22 22" aria-hidden>
        <rect width="22" height="22" rx="6" fill="var(--color-text)" />
        {cells.map((c, i) => (
          <rect key={i} x={c.x} y={c.y} width="4.4" height="4.4" rx="1.1" fill={c.on ? "var(--color-accent)" : "var(--color-bg)"} />
        ))}
      </svg>
      <span className="font-semibold tracking-[-0.02em]" style={{ fontSize: size }}>
        Scrambl
      </span>
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const focus = useUI((s) => s.focus);
  const toast = useUI((s) => s.toast);
  const loc = useLocation();
  // lessons, tests and the level check take the whole phone screen (they have their own close button)
  const immersive = /^\/learn\/(lesson|test|start)(\/|$)/.test(loc.pathname);

  const nav = (
    <nav className="flex flex-col gap-px">
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.end}
          className={({ isActive }) =>
            `flex items-center gap-2.5 h-9 pl-1.5 pr-2.5 rounded-lg text-[14px] transition-colors ${
              isActive ? "text-text font-semibold" : "text-muted font-medium hover:text-text"
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span className={`sticker transition-transform duration-200 ${isActive ? "scale-100" : "scale-0"}`} />
              <n.icon size={16} className={isActive ? "text-text" : "opacity-80"} />
              <span>{n.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="h-full flex">
      <aside
        className={`hidden md:flex flex-col w-52 shrink-0 border-r border-line bg-panel px-3 py-3 transition-opacity duration-200 ${
          focus ? "opacity-0 pointer-events-none" : ""
        }`}
      >
        <div className="pl-2.5 pr-1 pt-1 pb-5 flex items-center justify-between">
          <Wordmark />
          <StreakBadge />
        </div>
        {nav}
        <div className="mt-auto flex items-center gap-2.5 px-2 pt-3 border-t border-line">
          <div className="w-7 h-7 rounded-full bg-panel2 border border-line grid place-items-center text-xs font-semibold uppercase shrink-0">{user?.username?.[0]}</div>
          <div className="text-[13px] font-medium truncate flex-1">{user?.username}</div>
          <button className="btn btn-ghost btn-sm" title="Log out" onClick={logout}>
            <IconLogout size={16} />
          </button>
        </div>
      </aside>

      {/* phones: tab bar along the bottom, within thumb reach */}
      <nav
        className={`md:hidden ${immersive ? "!hidden" : ""} fixed bottom-0 inset-x-0 z-30 border-t border-line bg-bg/95 backdrop-blur pb-[env(safe-area-inset-bottom)] transition-opacity ${focus ? "opacity-0 pointer-events-none" : ""}`}
      >
        <div className="grid grid-cols-6 h-14">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) => `relative flex flex-col items-center justify-center gap-0.5 text-[10.5px] ${isActive ? "text-text font-semibold" : "text-muted font-medium"}`}
            >
              {({ isActive }) => (
                <>
                  <n.icon size={20} className={isActive ? "text-text" : ""} />
                  <span className={`absolute top-0 h-[3px] w-5 rounded-b-[3px] bg-accent transition-transform duration-200 origin-top ${isActive ? "scale-y-100" : "scale-y-0"}`} />
                  <span>{n.short ?? n.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {toast && (
        <div className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-5 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 text-sm shadow-xl fade-in bg-text text-bg rounded-md font-medium">{toast}</div>
      )}
      <main key={loc.pathname.split("/")[1]} className={`flex-1 min-w-0 h-full overflow-auto overscroll-contain md:pb-0 ${focus || immersive ? "" : "pb-[calc(3.5rem+env(safe-area-inset-bottom))]"} pt-[env(safe-area-inset-top)] md:pt-0`}>
        <Suspense fallback={<Loader className="h-full" />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
