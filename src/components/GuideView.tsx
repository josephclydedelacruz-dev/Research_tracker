import { ArrowRight, ArrowUpRight, FileText, FolderLock, Shield } from 'lucide-react';
import {
  DIVISIONS,
  PUBLIC_LINKS,
  type AppView,
  type DivisionCode,
  type PublicRecord,
} from '../data/libraryData';
import { useAuth } from '../context/AuthContext';

interface GuideViewProps {
  records: PublicRecord[];
  onBrowseDivision: (code: DivisionCode) => void;
  onNavigate: (view: AppView) => void;
}

const STEPS = [
  {
    number: '01',
    title: 'Submit your data request online',
    description:
      'Complete the department Jotform with your researcher details, institution, study title, and requested CDRRMD data scope.',
  },
  {
    number: '02',
    title: 'Department review & division routing',
    description:
      'CDRRMD staff log and classify your request internally, endorsing it to the relevant division while protecting sensitive records.',
  },
  {
    number: '03',
    title: 'Access approved documents securely',
    description:
      'Sign in with the Google account you provided to view files explicitly shared with you under My Files. Approved study summaries appear in the public catalog.',
  },
];

export function GuideView({
  records,
  onBrowseDivision,
  onNavigate,
}: GuideViewProps) {
  const { isAdmin } = useAuth();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#E2E6EC] pb-5">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#64748B]">
          Contributor &amp; Researcher Guide
        </p>
        <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0F2A43] sm:text-3xl">
          How Access Works for Researchers and Staff
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-[#475569]">
          Internal department records and sensitive files are restricted to authorized
          administrators. Researchers browse approved summaries and access only the
          documents specifically assigned to their verified Google account.
        </p>
      </div>

      <ol className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        {STEPS.map((step) => (
          <li key={step.number} className="flex flex-col border-t border-[#0F2A43] pt-4">
            <span className="font-mono text-xs font-semibold text-[#64748B] tabular-nums">
              {step.number}
            </span>
            <h3 className="mt-2 font-serif text-lg font-semibold leading-snug text-[#0F2A43]">
              {step.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              {step.description}
            </p>
          </li>
        ))}
      </ol>

      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col justify-between rounded border border-[#E2E6EC] bg-white p-5">
          <div>
            <FileText className="h-5 w-5 text-[#0F2A43]" />
            <h3 className="mt-3 font-serif text-lg font-semibold text-[#0F2A43]">
              Online Submission Form
            </h3>
            <p className="mt-1 text-sm text-[#475569]">
              File a request or research submission using the department Jotform.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('submit')}
              className="rounded bg-[#0F2A43] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E4F8A]"
            >
              Open Embedded Form
            </button>
            <a
              href={PUBLIC_LINKS.JOTFORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E4F8A] hover:underline"
            >
              Open Jotform
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded border border-[#E2E6EC] bg-white p-5">
          <div>
            {isAdmin ? (
              <Shield className="h-5 w-5 text-[#0F2A43]" />
            ) : (
              <FolderLock className="h-5 w-5 text-[#0F2A43]" />
            )}
            <h3 className="mt-3 font-serif text-lg font-semibold text-[#0F2A43]">
              {isAdmin ? 'Admin Workspace & Drive' : 'My Shared Files'}
            </h3>
            <p className="mt-1 text-sm text-[#475569]">
              {isAdmin
                ? 'Manage the internal tracker, restricted Google Drive repository, and researcher share grants.'
                : 'Sign in with Google to view any specific documents shared with your researcher email.'}
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate(isAdmin ? 'admin' : 'my-files')}
              className="rounded border border-[#CBD2DC] bg-white px-3.5 py-2 text-xs font-medium text-[#0F2A43] hover:bg-[#F1F4F8]"
            >
              {isAdmin ? 'Open Admin Workspace' : 'Open My Files'}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-12">
        <h3 className="font-serif text-xl font-semibold text-[#0F2A43]">
          CDRRMD Divisions
        </h3>
        <p className="mt-1 text-sm text-[#475569]">
          Select any division to browse its published records.
        </p>

        <div className="mt-4 divide-y divide-[#E2E6EC] rounded border border-[#E2E6EC] bg-white">
          {DIVISIONS.map((div) => {
            const count = records.filter((r) => r.divisions.includes(div.code)).length;
            return (
              <div
                key={div.code}
                className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
              >
                <div className="max-w-2xl">
                  <p className="font-mono text-xs font-medium text-[#64748B]">
                    {div.code} &middot; <span className="tabular-nums">{count}</span>{' '}
                    {count === 1 ? 'published record' : 'published records'}
                  </p>
                  <h4 className="mt-0.5 font-serif text-base font-semibold text-[#0F2A43]">
                    {div.name}
                  </h4>
                  <p className="mt-1 text-sm text-[#475569]">{div.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onBrowseDivision(div.code)}
                  className="inline-flex shrink-0 items-center gap-1.5 self-start whitespace-nowrap rounded border border-[#CBD2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#0F2A43] hover:bg-[#F1F4F8] sm:self-auto"
                >
                  Browse {div.code}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
