import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  DIVISIONS,
  FIELD_LIMITS,
  deriveInstitutionShort,
  parseResearchersCell,
  sanitizeHttpsUrl,
  toIsoDate,
  type DivisionCode,
  type RecordStatus,
  type SensitiveRecord,
  type SensitivityLevel,
} from '../data/libraryData';

export interface AdminRecordDraft {
  id?: string;
  icNumber: string;
  dateReceived: string;
  isoDate: string;
  title: string;
  hasFormalTitle: boolean;
  routeDescription: string;
  researchers: string[];
  institution: string;
  institutionShort: string;
  divisions: DivisionCode[];
  actionTaken: string;
  status: RecordStatus;
  sensitivity: SensitivityLevel;
  fileName: string;
  fileUrl: string;
  internalNotes: string;
  publishedToPublic: boolean;
}

interface AdminRecordModalProps {
  open: boolean;
  record: SensitiveRecord | null;
  onClose: () => void;
  onSave: (draft: AdminRecordDraft) => Promise<void>;
  onDelete?: (recordId: string) => Promise<void>;
}

export function AdminRecordModal({
  open,
  record,
  onClose,
  onSave,
  onDelete,
}: AdminRecordModalProps) {
  const [icNumber, setIcNumber] = useState('');
  const [dateReceived, setDateReceived] = useState('');
  const [title, setTitle] = useState('');
  const [routeDescription, setRouteDescription] = useState('');
  const [researchersText, setResearchersText] = useState('');
  const [institution, setInstitution] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [status, setStatus] = useState<RecordStatus>('Endorsed');
  const [sensitivity, setSensitivity] = useState<SensitivityLevel>('restricted');
  const [divisions, setDivisions] = useState<DivisionCode[]>([]);
  const [fileName, setFileName] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [publishedToPublic, setPublishedToPublic] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    if (record) {
      setIcNumber(record.icNumber);
      setDateReceived(record.dateReceived);
      setTitle(record.title);
      setRouteDescription(record.routeDescription);
      setResearchersText(record.researchers.join('; '));
      setInstitution(record.institution);
      setActionTaken(record.actionTaken);
      setStatus(record.status);
      setSensitivity(record.sensitivity);
      setDivisions(record.divisions);
      setFileName(record.fileName);
      setFileUrl(record.fileUrl);
      setInternalNotes(record.internalNotes);
      setPublishedToPublic(record.publishedToPublic);
    } else {
      const today = new Date();
      setIcNumber('');
      setDateReceived(
        today.toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: '2-digit',
        })
      );
      setTitle('');
      setRouteDescription('');
      setResearchersText('');
      setInstitution('');
      setActionTaken('Endorsed to HMD');
      setStatus('Endorsed');
      setSensitivity('restricted');
      setDivisions(['HMD']);
      setFileName('');
      setFileUrl('');
      setInternalNotes('');
      setPublishedToPublic(false);
    }
  }, [open, record]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, open]);

  if (!open) return null;

  const toggleDivision = (code: DivisionCode) => {
    setDivisions((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const safeTitle = title.trim().slice(0, FIELD_LIMITS.TITLE_MAX);
    if (safeTitle.length < 2) {
      setErrorMsg('Please enter a study or request title (at least 2 characters).');
      return;
    }

    const safeFileUrl = fileUrl.trim() ? sanitizeHttpsUrl(fileUrl) : '';
    if (fileUrl.trim() && !safeFileUrl) {
      setErrorMsg('Optional file URL must start with https://');
      return;
    }

    const safeDateLabel = dateReceived.trim().slice(0, FIELD_LIMITS.DATE_MAX) || 'Undated';
    const safeInst = institution.trim().slice(0, FIELD_LIMITS.INSTITUTION_MAX);

    setSaving(true);
    try {
      await onSave({
        id: record?.id,
        icNumber: icNumber.trim().slice(0, FIELD_LIMITS.IC_MAX),
        dateReceived: safeDateLabel,
        isoDate: toIsoDate(safeDateLabel),
        title: safeTitle,
        hasFormalTitle: true,
        routeDescription: routeDescription.trim().slice(0, FIELD_LIMITS.ROUTE_MAX),
        researchers: parseResearchersCell(researchersText),
        institution: safeInst,
        institutionShort: deriveInstitutionShort(safeInst),
        divisions,
        actionTaken: actionTaken.trim().slice(0, FIELD_LIMITS.ACTION_MAX),
        status,
        sensitivity,
        fileName: fileName.trim().slice(0, FIELD_LIMITS.FILENAME_MAX),
        fileUrl: safeFileUrl,
        internalNotes: internalNotes.trim().slice(0, FIELD_LIMITS.NOTES_MAX),
        publishedToPublic: status === 'Cancelled' ? false : publishedToPublic,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2A43]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-record-modal-title"
    >
      <div
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded border border-[#E2E6EC] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-[#E2E6EC] bg-white px-6 py-4">
          <h2
            id="admin-record-modal-title"
            className="font-serif text-xl font-semibold text-[#0F2A43]"
          >
            {record ? 'Edit Internal Record' : 'Add Internal Record'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E2E6EC] text-[#475569] hover:bg-[#F1F4F8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 px-6 py-5 text-sm">
          {errorMsg && (
            <div className="rounded border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
                IC Number
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.IC_MAX}
                value={icNumber}
                onChange={(e) => setIcNumber(e.target.value)}
                placeholder="e.g., 6313"
                className="mt-1 w-full rounded border border-[#CBD2DC] px-3 py-2 font-mono text-xs text-[#0F2A43]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
                Date Received
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.DATE_MAX}
                value={dateReceived}
                onChange={(e) => setDateReceived(e.target.value)}
                placeholder="e.g., 16 Dec 26"
                className="mt-1 w-full rounded border border-[#CBD2DC] px-3 py-2 font-mono text-xs text-[#0F2A43]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
              Research Title *
            </label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded border border-[#CBD2DC] px-3 py-2 text-sm text-[#0F2A43]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
              Route Description (Internal)
            </label>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.ROUTE_MAX}
              value={routeDescription}
              onChange={(e) => setRouteDescription(e.target.value)}
              className="mt-1 w-full rounded border border-[#CBD2DC] px-3 py-2 text-sm text-[#0F2A43]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
                Researcher(s) (separate with ;)
              </label>
              <input
                type="text"
                value={researchersText}
                onChange={(e) => setResearchersText(e.target.value)}
                placeholder="Name One; Name Two"
                className="mt-1 w-full rounded border border-[#CBD2DC] px-3 py-2 text-sm text-[#0F2A43]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
                Institution
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.INSTITUTION_MAX}
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="mt-1 w-full rounded border border-[#CBD2DC] px-3 py-2 text-sm text-[#0F2A43]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RecordStatus)}
                className="mt-1 w-full rounded border border-[#CBD2DC] bg-white px-3 py-2 text-sm text-[#0F2A43]"
              >
                <option value="Endorsed">Endorsed</option>
                <option value="Validation">Validation</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
                Sensitivity
              </label>
              <select
                value={sensitivity}
                onChange={(e) => setSensitivity(e.target.value as SensitivityLevel)}
                className="mt-1 w-full rounded border border-[#CBD2DC] bg-white px-3 py-2 text-sm text-[#0F2A43]"
              >
                <option value="public">Public-safe</option>
                <option value="restricted">Restricted</option>
                <option value="confidential">Confidential</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
                CDRRMD Action
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.ACTION_MAX}
                value={actionTaken}
                onChange={(e) => setActionTaken(e.target.value)}
                className="mt-1 w-full rounded border border-[#CBD2DC] px-3 py-2 text-sm text-[#0F2A43]"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
              Divisions
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {DIVISIONS.map((div) => {
                const selected = divisions.includes(div.code);
                return (
                  <button
                    key={div.code}
                    type="button"
                    onClick={() => toggleDivision(div.code)}
                    aria-pressed={selected}
                    className={`rounded border px-3 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-[#0F2A43] bg-[#0F2A43] text-white'
                        : 'border-[#CBD2DC] bg-white text-[#334155] hover:bg-[#F1F4F8]'
                    }`}
                  >
                    {div.code}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
                Logged Filename (Admin only)
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.FILENAME_MAX}
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="mt-1 w-full rounded border border-[#CBD2DC] px-3 py-2 font-mono text-xs text-[#0F2A43]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
                Direct File URL (https://, optional)
              </label>
              <input
                type="url"
                maxLength={FIELD_LIMITS.URL_MAX}
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="mt-1 w-full rounded border border-[#CBD2DC] px-3 py-2 font-mono text-xs text-[#0F2A43]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
              Internal Notes (Admin only)
            </label>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.NOTES_MAX}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              className="mt-1 w-full rounded border border-[#CBD2DC] px-3 py-2 text-sm text-[#0F2A43]"
            />
          </div>

          <label className="flex items-start gap-2.5 rounded border border-[#E2E6EC] bg-[#F8F9FB] px-3.5 py-3">
            <input
              type="checkbox"
              disabled={status === 'Cancelled'}
              checked={status !== 'Cancelled' && publishedToPublic}
              onChange={(e) => setPublishedToPublic(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#0F2A43]"
            />
            <span className="text-xs leading-relaxed text-[#334155]">
              <strong className="font-semibold text-[#0F2A43]">
                Publish sanitized summary to public Library
              </strong>
              <br />
              Shares only the title, institution, researcher names, divisions, and
              status. IC numbers, filenames, internal notes, and file URLs remain private.
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E6EC] pt-4">
            {record && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  void onDelete(record.id).then(onClose);
                }}
                className="inline-flex items-center gap-1.5 rounded border border-[#FECACA] bg-white px-3 py-2 text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Record
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-[#CBD2DC] bg-white px-4 py-2 text-xs font-medium text-[#0F2A43] hover:bg-[#F1F4F8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded bg-[#0F2A43] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E4F8A] disabled:opacity-60"
              >
                {saving ? 'Saving…' : record ? 'Save Changes' : 'Add Record'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
