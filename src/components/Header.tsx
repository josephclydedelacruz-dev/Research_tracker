import { useState } from 'react';
import { LogOut, Menu, Shield, User as UserIcon, X } from 'lucide-react';
import type { AppView } from '../data/libraryData';
import { useAuth } from '../context/AuthContext';

interface HeaderProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
}

export function Header({ activeView, onSelectView }: HeaderProps) {
  const { authReady, user, isAdmin, signInWithGoogle, signOutUser } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'library', label: 'Library' },
    { id: 'my-files', label: 'My Files' },
    { id: 'submit', label: 'Submit' },
    { id: 'guide', label: 'Guide' },
    ...(isAdmin ? [{ id: 'admin' as AppView, label: 'Admin' }] : []),
  ];

  const handleNav = (view: AppView) => {
    onSelectView(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E6EC] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => handleNav('library')}
          className="flex shrink-0 items-center gap-2.5 text-left whitespace-nowrap"
        >
          <img
            src={`${import.meta.env.BASE_URL}assets/cdrrmd-logo.png`}
            alt="Butuan City CDRRMD Seal"
            referrerPolicy="no-referrer"
            className="h-8 w-8 shrink-0 object-contain"
          />
          <span className="font-serif text-base font-semibold tracking-tight text-[#0F2A43] sm:text-lg">
            CDRRMD Research Library
          </span>
        </button>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative shrink-0 whitespace-nowrap px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#0F2A43]'
                    : 'text-[#64748B] hover:text-[#0F2A43]'
                }`}
              >
                {item.id === 'admin' && (
                  <Shield className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
                )}
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-3.5 bottom-0 h-[2px] bg-[#0F2A43]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {!authReady ? (
            <span className="hidden text-xs text-[#94A3B8] sm:inline">Checking…</span>
          ) : user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={() => handleNav(isAdmin ? 'admin' : 'my-files')}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[#E2E6EC] bg-[#F8F9FB] px-3 py-1.5 text-xs font-medium text-[#0F2A43] hover:bg-[#F1F4F8]"
                title={user.email ?? undefined}
              >
                {isAdmin ? (
                  <Shield className="h-3.5 w-3.5 text-[#1E4F8A]" />
                ) : (
                  <UserIcon className="h-3.5 w-3.5 text-[#475569]" />
                )}
                <span>{isAdmin ? 'Admin' : 'Researcher'}</span>
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                aria-label="Sign out"
                title="Sign out"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#E2E6EC] text-[#475569] hover:bg-[#F1F4F8] hover:text-[#0F2A43]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="hidden shrink-0 whitespace-nowrap rounded bg-[#0F2A43] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E4F8A] sm:inline-flex"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded border border-[#E2E6EC] text-[#0F2A43] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E2E6EC] bg-white px-4 py-3 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex w-full items-center justify-between rounded px-3 py-2.5 text-left text-sm font-medium ${
                    isActive
                      ? 'bg-[#F1F4F8] text-[#0F2A43]'
                      : 'text-[#475569] hover:bg-[#F8F9FB]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <div className="mt-2 border-t border-[#E2E6EC] pt-2">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void signOutUser();
                  }}
                  className="flex w-full items-center justify-between rounded px-3 py-2 text-left text-sm font-medium text-[#991B1B] hover:bg-[#F8F9FB]"
                >
                  <span>Sign Out ({isAdmin ? 'Admin' : 'Researcher'})</span>
                  <LogOut className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void signInWithGoogle();
                  }}
                  className="w-full rounded bg-[#0F2A43] px-3 py-2 text-center text-sm font-medium text-white hover:bg-[#1E4F8A]"
                >
                  Sign In with Google
                </button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
