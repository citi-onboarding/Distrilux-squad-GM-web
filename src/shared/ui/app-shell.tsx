import { useId, type ChangeEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Banner } from "./banner";
import { BrandMark } from "./brand-mark";
import { SyncStatus } from "./sync-status";
import type { SyncStatusState } from "./sync-status";

const MOBILE_SIGN_OUT_VALUE = "__sign_out__";

export type AppShellNavItem = {
  id: string;
  label: string;
  to?: string;
  onClick?: () => void;
  active?: boolean;
  badge?: string;
  icon?: ReactNode;
};

export type AppShellUser = {
  name: string;
  role: string;
  initials: string;
  onSignOut?: () => void;
  signOutDisabled?: boolean;
};

export type AppShellProps = {
  navItems: readonly AppShellNavItem[];
  dateLabel?: string;
  syncStatus?: SyncStatusState;
  syncedAt?: string;
  offlineNotice?: string;
  user?: AppShellUser;
  children: ReactNode;
};

export function AppShell({
  navItems,
  dateLabel,
  syncStatus = "online",
  syncedAt,
  offlineNotice,
  user,
  children,
}: AppShellProps) {
  const navigate = useNavigate();
  const mobileNavId = useId();
  const activeItem = navItems.find((item) => item.active);
  const showSyncStatus = syncStatus === "pending" || Boolean(syncedAt);
  const mobileNavValue = activeItem ? activeItem.id : "";
  const hasMobileNav = navItems.length > 0 || Boolean(user?.onSignOut);

  function handleMobileNavChange(event: ChangeEvent<HTMLSelectElement>) {
    const selectedValue = event.target.value;

    if (!selectedValue) {
      return;
    }

    if (selectedValue === MOBILE_SIGN_OUT_VALUE) {
      user?.onSignOut?.();
      return;
    }

    const selectedItem = navItems.find((item) => item.id === selectedValue);
    if (!selectedItem) {
      return;
    }

    if (selectedItem.to) {
      void navigate(selectedItem.to);
      return;
    }

    selectedItem.onClick?.();
  }

  return (
    <div className="ds-canvas flex min-h-screen w-full flex-col overflow-x-clip lg:flex-row">
      <header className="ds-sidebar border-border-subtle text-ink-strong flex w-full flex-col border-b lg:hidden">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3">
          <BrandMark subtitle="Portal de Pedidos" />
          {showSyncStatus ? (
            <SyncStatus status={syncStatus} syncedAt={syncedAt} />
          ) : null}
        </div>

        {hasMobileNav ? (
          <div className="border-border-subtle bg-background-deep/70 border-t px-4 py-2.5">
            <label htmlFor={mobileNavId} className="sr-only">
              Navegação do portal
            </label>
            <select
              id={mobileNavId}
              value={mobileNavValue}
              onChange={handleMobileNavChange}
              className="ds-input border-border-strong bg-surface-input text-ink min-h-10 w-full max-w-full rounded-md border px-3 text-sm font-medium transition-colors"
            >
              {!activeItem ? (
                <option value="" disabled>
                  Ir para uma área do portal...
                </option>
              ) : null}
              {navItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.badge ? `${item.label} (${item.badge})` : item.label}
                </option>
              ))}
              {user?.onSignOut ? (
                <option
                  value={MOBILE_SIGN_OUT_VALUE}
                  disabled={user.signOutDisabled}
                >
                  Sair
                </option>
              ) : null}
            </select>
          </div>
        ) : null}
      </header>

      <aside className="ds-sidebar border-border-subtle text-ink-strong hidden lg:flex lg:w-[248px] lg:flex-none lg:flex-col lg:gap-7 lg:border-r lg:px-3.5 lg:py-5">
        <div className="px-1.5 lg:sticky lg:top-5">
          <BrandMark subtitle="Portal de Pedidos" />

          <nav aria-label="Menu principal" className="mt-7 grid gap-1">
            {navItems.map((item) => {
              const itemClasses = `flex min-h-[42px] w-full items-center gap-3 rounded-md px-3 text-left text-[14.5px] font-medium no-underline transition-colors ${
                item.active
                  ? "ds-nav-active text-ink-strong"
                  : "text-ink-muted hover:bg-ink-strong/5 hover:text-ink-strong"
              }`;

              const inner = (
                <>
                  {item.icon ? (
                    <span
                      aria-hidden="true"
                      className={
                        item.active
                          ? "text-brand drop-shadow-[0_0_6px_rgba(242,183,5,0.6)]"
                          : "text-current"
                      }
                    >
                      {item.icon}
                    </span>
                  ) : null}
                  <span className="flex-1">{item.label}</span>
                  {item.badge ? (
                    <span className="bg-brand text-ink-inverse inline-flex h-5.5 min-w-5.5 items-center justify-center rounded-full px-1.5 text-xs font-bold">
                      {item.badge}
                    </span>
                  ) : null}
                </>
              );

              if (item.to) {
                return (
                  <Link
                    key={item.id}
                    to={item.to}
                    aria-current={item.active ? "page" : undefined}
                    className={itemClasses}
                  >
                    {inner}
                  </Link>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  aria-current={item.active ? "page" : undefined}
                  className={`${itemClasses} cursor-pointer border-0 bg-transparent`}
                >
                  {inner}
                </button>
              );
            })}
          </nav>
        </div>

        {user ? (
          <div className="border-ink-strong/10 bg-background-deep/80 mt-auto flex items-center gap-3 border-t px-1.5 pt-4 lg:sticky lg:bottom-0 lg:-mx-3.5 lg:-mb-5 lg:px-5 lg:pb-5">
            <div
              aria-hidden="true"
              className="bg-brand text-ink-inverse flex h-9.5 w-9.5 flex-none items-center justify-center rounded-full text-sm font-bold shadow-[0_0_0_3px_rgba(242,183,5,0.2)]"
            >
              {user.initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-ink-strong truncate text-sm font-semibold">
                {user.name}
              </div>
              <div className="text-ink-muted text-xs">{user.role}</div>
            </div>
            {user.onSignOut ? (
              <button
                type="button"
                onClick={user.onSignOut}
                disabled={user.signOutDisabled}
                aria-label="Sair"
                className="bg-ink-strong/5 text-ink-secondary hover:bg-ink-strong/10 hover:text-ink-strong flex h-10 w-10 flex-none cursor-pointer items-center justify-center rounded-md border-0 transition-colors disabled:cursor-not-allowed disabled:opacity-45"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
                  <path d="M10 17l5-5-5-5" />
                  <path d="M15 12H3" />
                </svg>
              </button>
            ) : null}
          </div>
        ) : null}
      </aside>

      <div className="flex w-full min-w-0 flex-1 flex-col">
        {dateLabel || showSyncStatus ? (
          <div className="ds-topbar border-border-subtle sticky top-0 z-30 hidden min-h-16 flex-wrap items-center justify-between gap-3 border-b px-8 py-2.5 lg:flex">
            <div className="text-ink-muted text-[13px]">{dateLabel ?? ""}</div>
            {showSyncStatus ? (
              <SyncStatus status={syncStatus} syncedAt={syncedAt} />
            ) : null}
          </div>
        ) : null}

        {syncStatus === "offline" && offlineNotice ? (
          <Banner tone="warning" className="rounded-none px-4 sm:px-8">
            {offlineNotice}
          </Banner>
        ) : null}

        <main className="ds-fade w-full max-w-[1360px] min-w-0 flex-1 px-4 pt-6 pb-16 sm:px-8 sm:pt-7">
          {children}
        </main>
      </div>
    </div>
  );
}
