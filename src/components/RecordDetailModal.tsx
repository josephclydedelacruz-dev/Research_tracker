import { useEffect } from 'react';
import { FolderLock, X } from 'lucide-react';
import {
  DIVISION_MAP,
  getStatusTextClass,
  type PublicRecord,
} from '../data/libraryData';

interface RecordDetailModalProps {
  record: PublicRecord | null;
  onClose: () => void;
  onOpenMyFiles: () => void;
  onOpenSubmit: () => void;
}

export function RecordDetailModal({
  record,
  onClose,
  onOpenMyFiles,
  onOpenSubmit,
}: RecordDetailModalProps) {
  useEffect(() => {
    if (!record) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [record, onClose]);

  if (!record) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2A43]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-detail-title"
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded border border-[#E2E6EC] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-start justify-between gap-4 border-b border-[#E2E6EC] bg-white px-6 py-4">
          <div>
            <p className="font-mono text-xs text-[#64748B] tabular-nums">
              Received {record.dateReceived} &middot;{' '}
              <span className={`font-medium ${getStatusTextClass(record.status)}`}>
                {record.status}
              </span>
            </p>
            <h2
              id="record-detail-title"
              className="mt-1.5 font-serif text-xl font-semibold leading-snug text-[#0F2A43]"
            >
              {record.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close record details"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#E2E6EC] text-[#475569] transition-colors hover:bg-[#F1F4F8] hover:text-[#0F2A43]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5">
          <dl className="divide-y divide-[#E2E6EC] text-sm">
            <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
              <dt className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
                Researcher(s)
              </dt>
              <dd className="text-[#0F2A43] sm:col-span-2">
                {record.researchers.join(', ') || 'Not listed'}
              </dd>
            </div>

            <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
              <dt className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
                Institution
              </dt>
              <dd className="text-[#0F2A43] sm:col-span-2">{record.institution}</dd>
            </div>

            {record.summary && (
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
                  Scope Summary
                </dt>
                <dd className="leading-relaxed text-[#334155] sm:col-span-2">
                  {record.summary}
                </dd>
              </div>
            )}

            <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
              <dt className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
                Division(s)
              </dt>
              <dd className="text-[#0F2A43] sm:col-span-2">
                {record.divisions.length > 0
                  ? record.divisions
                      .map((code) => `${DIVISION_MAP[code].name} (${code})`)
                      .join(' · ')
                  : 'General department review'}
              </dd>
            </div>

            <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
              <dt className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
                Files &amp; Attachments
              </dt>
              <dd className="text-[#475569] sm:col-span-2">
                Internal documents and request scans are restricted. If CDRRMD staff
                shared files with your Google account, view them under My Files.
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-[#E2E6EC] pt-5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMyFiles();
              }}
              className="inline-flex items-center gap-1.5 rounded border border-[#CBD2DC] bg-white px-3.5 py-2 text-xs font-medium text-[#0F2A43] transition-colors hover:bg-[#F1F4F8]"
            >
              <FolderLock className="h-3.5 w-3.5" />
              My Shared Files
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSubmit();
              }}
              className="inline-flex items-center gap-1.5 rounded bg-[#0F2A43] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E4F8A]"
            >
              Request Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
