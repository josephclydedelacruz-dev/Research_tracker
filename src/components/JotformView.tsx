import { useState } from 'react';
import { ArrowUpRight, RefreshCw } from 'lucide-react';
import { PUBLIC_LINKS } from '../data/libraryData';

export function JotformView() {
  const [loading, setLoading] = useState(true);
  const [frameKey, setFrameKey] = useState(0);

  const handleReload = () => {
    setLoading(true);
    setFrameKey((k) => k + 1);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E6EC] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#64748B]">
            Online Submission &middot; Jotform
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0F2A43] sm:text-3xl">
            Research &amp; Data Request Form
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-[#475569]">
            Submit your request or research documentation directly below. Keep your
            confirmation details or assigned reference number for department follow-up.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReload}
            className="inline-flex items-center gap-1.5 rounded border border-[#CBD2DC] bg-white px-3 py-2 text-xs font-medium text-[#0F2A43] hover:bg-[#F1F4F8]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reload Form
          </button>
          <a
            href={PUBLIC_LINKS.JOTFORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-[#0F2A43] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E4F8A]"
          >
            Open in New Tab
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <div className="relative mt-6 overflow-hidden rounded border border-[#E2E6EC] bg-white">
        {loading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/90 px-4 text-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#CBD2DC] border-t-[#0F2A43]" />
            <p className="mt-3 text-sm text-[#475569]">Loading Jotform submission portal…</p>
            <a
              href={PUBLIC_LINKS.JOTFORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 text-xs font-medium text-[#1E4F8A] underline"
            >
              Open form directly if it does not appear
            </a>
          </div>
        )}

        <iframe
          key={frameKey}
          src={PUBLIC_LINKS.JOTFORM_URL}
          title="CDRRMD Jotform Submission Form"
          onLoad={() => setLoading(false)}
          className="h-[780px] w-full border-0 bg-white"
          allow="geolocation; microphone; camera; fullscreen"
        />
      </div>

      <p className="mt-3 text-xs text-[#64748B]">
        Hosted securely on Jotform &middot;{' '}
        <a
          href={PUBLIC_LINKS.JOTFORM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#1E4F8A] hover:underline"
        >
          {PUBLIC_LINKS.JOTFORM_URL}
        </a>
      </p>
    </div>
  );
}
