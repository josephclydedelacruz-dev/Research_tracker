import { useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import {
  DIVISIONS,
  DIVISION_MAP,
  getResearcherCounts,
  getStatusTextClass,
  getUniqueInstitutions,
  type DivisionCode,
  type PublicRecord,
  type PublicStatus,
} from '../data/libraryData';

type DivisionFilter = 'ALL' | 'VALIDATION' | DivisionCode;
type SortMode = 'newest' | 'oldest' | 'title';

interface ResearchLibraryViewProps {
  records: PublicRecord[];
  loading: boolean;
  selectedDivision: DivisionFilter;
  onSelectDivision: (division: DivisionFilter) => void;
  onSelectRecord: (record: PublicRecord) => void;
  onOpenSubmit: () => void;
}

export function ResearchLibraryView({
  records,
  loading,
  selectedDivision,
  onSelectDivision,
  onSelectRecord,
  onOpenSubmit,
}: ResearchLibraryViewProps) {
  const [query, setQuery] = useState('');
  const [institution, setInstitution] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | PublicStatus>('');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [selectedAuthor, setSelectedAuthor] = useState('');

  const institutions = useMemo(() => getUniqueInstitutions(records), [records]);

  const divisionScoped = useMemo(() => {
    return records.filter((r) => {
      if (selectedDivision === 'ALL') return true;
      if (selectedDivision === 'VALIDATION') return r.status === 'Validation';
      return r.divisions.includes(selectedDivision);
    });
  }, [records, selectedDivision]);

  const researchers = useMemo(
    () => getResearcherCounts(divisionScoped),
    [divisionScoped]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return divisionScoped
      .filter((r) => {
        if (institution && r.institutionShort !== institution) return false;
        if (statusFilter && r.status !== statusFilter) return false;
        if (selectedAuthor && !r.researchers.includes(selectedAuthor)) return false;
        if (!q) return true;
        const hay = [
          r.title,
          r.summary,
          r.dateReceived,
          r.institution,
          ...r.researchers,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        if (sortMode === 'title') return a.title.localeCompare(b.title);
        if (sortMode === 'oldest') return a.isoDate.localeCompare(b.isoDate);
        return b.isoDate.localeCompare(a.isoDate) || a.title.localeCompare(b.title);
      });
  }, [divisionScoped, institution, query, selectedAuthor, sortMode, statusFilter]);

  const divisionCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: records.length,
      VALIDATION: records.filter((r) => r.status === 'Validation').length,
    };
    DIVISIONS.forEach((d) => {
      counts[d.code] = records.filter((r) => r.divisions.includes(d.code)).length;
    });
    return counts;
  }, [records]);

  const activeDivisionMeta =
    selectedDivision !== 'ALL' && selectedDivision !== 'VALIDATION'
      ? DIVISION_MAP[selectedDivision]
      : null;

  const hasFilters = Boolean(query || institution || statusFilter || selectedAuthor);

  const handleResetFilters = () => {
    setQuery('');
    setInstitution('');
    setStatusFilter('');
    setSelectedAuthor('');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="lg:border-r lg:border-[#E2E6EC] lg:pr-6">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#64748B]">
            Browse Collection
          </p>
          <div className="mt-3 flex flex-col gap-0.5">
            <button
              type="button"
              onClick={() => {
                onSelectDivision('ALL');
                setSelectedAuthor('');
              }}
              className={`flex w-full items-center justify-between rounded px-3 py-2 text-left text-sm transition-colors ${
                selectedDivision === 'ALL'
                  ? 'bg-[#0F2A43] font-medium text-white'
                  : 'text-[#334155] hover:bg-[#F1F4F8]'
              }`}
            >
              <span>All Published</span>
              <span
                className={`font-mono text-xs tabular-nums ${
                  selectedDivision === 'ALL' ? 'text-white/80' : 'text-[#64748B]'
                }`}
              >
                {divisionCounts.ALL}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectDivision('VALIDATION');
                setSelectedAuthor('');
              }}
              className={`flex w-full items-center justify-between rounded px-3 py-2 text-left text-sm transition-colors ${
                selectedDivision === 'VALIDATION'
                  ? 'bg-[#0F2A43] font-medium text-white'
                  : 'text-[#334155] hover:bg-[#F1F4F8]'
              }`}
            >
              <span>Instrument Validation</span>
              <span
                className={`font-mono text-xs tabular-nums ${
                  selectedDivision === 'VALIDATION' ? 'text-white/80' : 'text-[#64748B]'
                }`}
              >
                {divisionCounts.VALIDATION}
              </span>
            </button>
          </div>

          <p className="mt-6 text-xs font-medium uppercase tracking-[0.12em] text-[#64748B]">
            Divisions
          </p>
          <div className="mt-3 flex flex-col gap-0.5">
            {DIVISIONS.map((div) => {
              const isSelected = selectedDivision === div.code;
              return (
                <button
                  key={div.code}
                  type="button"
                  onClick={() => {
                    onSelectDivision(div.code);
                    setSelectedAuthor('');
                  }}
                  className={`flex w-full items-center justify-between rounded px-3 py-2 text-left text-sm transition-colors ${
                    isSelected
                      ? 'bg-[#0F2A43] font-medium text-white'
                      : 'text-[#334155] hover:bg-[#F1F4F8]'
                  }`}
                >
                  <span className="truncate pr-2">{div.shortName}</span>
                  <span
                    className={`shrink-0 font-mono text-xs tabular-nums ${
                      isSelected ? 'text-white/80' : 'text-[#64748B]'
                    }`}
                  >
                    {divisionCounts[div.code]}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        <div>
          <div className="border-b border-[#E2E6EC] pb-5">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#64748B]">
              Public Catalog /{' '}
              {selectedDivision === 'ALL'
                ? 'All Published'
                : selectedDivision === 'VALIDATION'
                ? 'Instrument Validation'
                : activeDivisionMeta?.code}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0F2A43] sm:text-3xl">
              {selectedDivision === 'ALL'
                ? 'Approved Research Catalog'
                : selectedDivision === 'VALIDATION'
                ? 'Instrument Validation Requests'
                : activeDivisionMeta?.name}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[#475569]">
              {selectedDivision === 'ALL'
                ? 'Sanitized research entries approved for public browsing. Sensitive internal files and control logs require department admin access.'
                : selectedDivision === 'VALIDATION'
                ? 'Public summary of research instrument validation entries.'
                : activeDivisionMeta?.description}
            </p>
          </div>

          <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, researcher, institution, or keyword"
                aria-label="Search public research catalog"
                className="w-full rounded border border-[#CBD2DC] bg-white py-2 pl-9 pr-3 text-sm text-[#0F2A43] placeholder:text-[#94A3B8]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                aria-label="Filter by institution"
                className="rounded border border-[#CBD2DC] bg-white px-3 py-2 text-sm text-[#0F2A43]"
              >
                <option value="">All institutions</option>
                {institutions.map((inst) => (
                  <option key={inst} value={inst}>
                    {inst}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as '' | PublicStatus)}
                aria-label="Filter by status"
                className="rounded border border-[#CBD2DC] bg-white px-3 py-2 text-sm text-[#0F2A43]"
              >
                <option value="">All statuses</option>
                <option value="Endorsed">Endorsed</option>
                <option value="Validation">Validation</option>
              </select>

              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="Sort research records"
                className="rounded border border-[#CBD2DC] bg-white px-3 py-2 text-sm text-[#0F2A43]"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="title">Title A–Z</option>
              </select>
            </div>
          </div>

          {researchers.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium uppercase tracking-wider text-[#64748B]">
                Researcher:
              </span>
              {researchers.slice(0, 10).map((item) => {
                const active = selectedAuthor === item.name;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setSelectedAuthor(active ? '' : item.name)}
                    aria-pressed={active}
                    className={`rounded border px-2.5 py-1 text-xs transition-colors ${
                      active
                        ? 'border-[#0F2A43] bg-[#0F2A43] text-white'
                        : 'border-[#E2E6EC] bg-white text-[#334155] hover:border-[#94A3B8]'
                    }`}
                  >
                    {item.name}
                    <span
                      className={`ml-1.5 font-mono tabular-nums ${
                        active ? 'text-white/75' : 'text-[#64748B]'
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
              {selectedAuthor && (
                <button
                  type="button"
                  onClick={() => setSelectedAuthor('')}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#1E4F8A] hover:underline"
                >
                  <X className="h-3 w-3" />
                  Clear
                </button>
              )}
            </div>
          )}

          <div className="mt-5 flex items-center justify-between text-xs text-[#64748B]">
            <p className="tabular-nums">
              Showing <strong className="font-semibold text-[#0F2A43]">{filtered.length}</strong>{' '}
              of {divisionScoped.length} published records
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="font-medium text-[#1E4F8A] hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>

          {loading ? (
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {[1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-44 animate-pulse rounded border border-[#E2E6EC] bg-white p-5"
                />
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {filtered.map((record) => {
                const divLabel =
                  record.divisions.length > 0
                    ? record.divisions.join(', ')
                    : record.status;

                return (
                  <button
                    key={record.id}
                    type="button"
                    onClick={() => onSelectRecord(record)}
                    className="group flex h-full flex-col justify-between rounded border border-[#E2E6EC] bg-white p-5 text-left transition-colors hover:border-[#0F2A43]/40 hover:bg-[#FCFDFE]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-medium text-[#64748B] tabular-nums">
                          {record.dateReceived}
                        </span>
                        <span className={`font-medium ${getStatusTextClass(record.status)}`}>
                          {divLabel}
                        </span>
                      </div>

                      <h3 className="mt-2.5 font-serif text-lg font-semibold leading-snug text-[#0F2A43] group-hover:text-[#1E4F8A]">
                        {record.title}
                      </h3>

                      {record.summary && (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#475569]">
                          {record.summary}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 border-t border-[#F1F4F8] pt-3">
                      <p className="text-xs font-medium text-[#0F2A43]">
                        {record.researchers.join(', ')}
                      </p>
                      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-[#64748B]">
                        <span className="truncate">{record.institutionShort}</span>
                        <span className="inline-flex shrink-0 items-center gap-1 font-medium text-[#1E4F8A] opacity-80 transition-opacity group-hover:opacity-100">
                          Details
                          <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 rounded border border-dashed border-[#CBD2DC] bg-white px-6 py-12 text-center">
              <p className="font-serif text-lg font-semibold text-[#0F2A43]">
                {records.length === 0
                  ? 'No public records published yet'
                  : divisionScoped.length === 0
                  ? 'No published research in this division yet'
                  : 'No records match your current filters'}
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#64748B]">
                {records.length === 0
                  ? 'Approved research entries appear here once published by department administrators. Sensitive files remain restricted to authorized staff and assigned researchers.'
                  : divisionScoped.length === 0
                  ? 'Endorsed studies referencing this division will appear here once published.'
                  : 'Try clearing your search terms or adjusting the institution and status filters.'}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                {divisionScoped.length === 0 ? (
                  <button
                    type="button"
                    onClick={onOpenSubmit}
                    className="rounded bg-[#0F2A43] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E4F8A]"
                  >
                    Submit a Request
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="rounded border border-[#CBD2DC] bg-white px-4 py-2 text-sm font-medium text-[#0F2A43] hover:bg-[#F1F4F8]"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
