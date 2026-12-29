import { ArrowUpRight } from 'lucide-react';
import { PUBLIC_LINKS, type AppView } from '../data/libraryData';
import { useAuth } from '../context/AuthContext';

interface FooterProps {
  onNavigate: (view: AppView) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { isAdmin } = useAuth();

  return (
    <footer className="mt-16 border-t border-[#E2E6EC] bg-white">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <img
            src={`${import.meta.env.BASE_URL}assets/cdrrmd-logo.png`}
            alt="Butuan City CDRRMD Seal"
            referrerPolicy="no-referrer"
            className="h-9 w-9 shrink-0 object-contain"
          />
          <div>
            <p className="font-serif text-sm font-semibold text-[#0F2A43]">
              Butuan City CDRRMD Research Library
            </p>
            <p className="text-xs text-[#64748B]">
              Disaster Risk Reduction and Management Department
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#475569]">
          <button
            type="button"
            onClick={() => onNavigate('my-files')}
            className="hover:text-[#0F2A43]"
          >
            My Shared Files
          </button>
          <button
            type="button"
            onClick={() => onNavigate('guide')}
            className="hover:text-[#0F2A43]"
          >
            Access Guide
          </button>
          <a
            href={PUBLIC_LINKS.JOTFORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#0F2A43]"
          >
            Jotform Portal
            <ArrowUpRight className="h-3 w-3" />
          </a>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="hover:text-[#0F2A43]"
            >
              Admin Workspace
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
