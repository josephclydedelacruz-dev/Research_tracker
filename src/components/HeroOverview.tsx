import { FileText, FolderLock, Shield } from 'lucide-react';
import type { AppView, PublicRecord } from '../data/libraryData';
import { useAuth } from '../context/AuthContext';

interface HeroOverviewProps {
  records: PublicRecord[];
  onNavigate: (view: AppView) => void;
}

export function HeroOverview({ records, onNavigate }: HeroOverviewProps) {
  const { isAdmin } = useAuth();
  const totalPublic = records.length;
  const endorsedCount = records.filter((r) => r.status === 'Endorsed').length;
  const validationCount = records.filter((r) => r.status === 'Validation').length;
  const uniqueInstitutions = new Set(records.map((r) => r.institutionShort)).size;

  return (
    <section className="border-b border-[#E2E6EC] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#64748B]">
              City Government of Butuan &middot; CDRRMD
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight tracking-tight text-[#0F2A43] sm:text-4xl">
              Butuan City Disaster Risk Reduction and Management Department Research Library
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#475569] sm:text-base">
              Browse approved public research records across department divisions,
              submit data requests online, or sign in to view documents shared
              specifically with your researcher account.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('submit')}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded bg-[#0F2A43] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E4F8A]"
            >
              <FileText className="h-4 w-4" />
              Submit Request
            </button>
            <button
              type="button"
              onClick={() => onNavigate('my-files')}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded border border-[#CBD2DC] bg-white px-4 py-2.5 text-sm font-medium text-[#0F2A43] transition-colors hover:bg-[#F1F4F8]"
            >
              <FolderLock className="h-4 w-4" />
              My Shared Files
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2 py-2 text-sm font-medium text-[#1E4F8A] hover:underline"
              >
                <Shield className="h-4 w-4" />
                Admin Workspace
              </button>
            )}
          </div>
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-4 border-t border-[#E2E6EC] pt-6 sm:grid-cols-4">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
              Published Records
            </dt>
            <dd className="mt-1 font-mono text-2xl font-semibold text-[#0F2A43] tabular-nums">
              {totalPublic}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
              Endorsed Studies
            </dt>
            <dd className="mt-1 font-mono text-2xl font-semibold text-[#0F2A43] tabular-nums">
              {endorsedCount}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
              Validation Records
            </dt>
            <dd className="mt-1 font-mono text-2xl font-semibold text-[#0F2A43] tabular-nums">
              {validationCount}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
              Partner Institutions
            </dt>
            <dd className="mt-1 font-mono text-2xl font-semibold text-[#0F2A43] tabular-nums">
              {uniqueInstitutions}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
