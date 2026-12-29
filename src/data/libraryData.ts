export type DivisionCode = 'HMD' | 'PDMD' | 'DPD' | 'ROD';

export type PublicStatus = 'Endorsed' | 'Validation';
export type RecordStatus = 'Endorsed' | 'Validation' | 'Cancelled';
export type SensitivityLevel = 'public' | 'restricted' | 'confidential';

export type AppView = 'library' | 'my-files' | 'submit' | 'guide' | 'admin';

export interface DivisionInfo {
  code: DivisionCode;
  name: string;
  shortName: string;
  description: string;
  accentHex: string;
}

export interface PublicRecord {
  id: string;
  title: string;
  summary: string;
  researchers: string[];
  institution: string;
  institutionShort: string;
  divisions: DivisionCode[];
  status: PublicStatus;
  dateReceived: string;
  isoDate: string;
  createdByUid?: string;
}

export interface SensitiveRecord {
  id: string;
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
  createdByUid?: string;
}

export interface SharedGrant {
  id: string;
  recordId: string;
  recordTitle: string;
  researcherEmail: string;
  fileLabel: string;
  fileUrl: string;
  note: string;
  grantedByUid: string;
}

export interface PrivateRepositorySettings {
  driveFolderUrl: string;
  driveFolderId: string;
  seedCompleted: boolean;
}

export const PUBLIC_LINKS = {
  JOTFORM_URL: 'https://form.jotform.com/263068450971462',
} as const;

export const FIELD_LIMITS = {
  TITLE_MAX: 300,
  SUMMARY_MAX: 600,
  ROUTE_MAX: 600,
  IC_MAX: 60,
  DATE_MAX: 40,
  INSTITUTION_MAX: 200,
  INSTITUTION_SHORT_MAX: 40,
  ACTION_MAX: 200,
  FILENAME_MAX: 260,
  URL_MAX: 500,
  NOTES_MAX: 1000,
  EMAIL_MAX: 200,
  NAME_MAX: 120,
  RESEARCHERS_MAX: 10,
} as const;

export const DIVISIONS: DivisionInfo[] = [
  {
    code: 'HMD',
    name: 'Hazards Monitoring Division',
    shortName: 'Hazards Monitoring',
    description:
      'Hazard assessments, climate-related records, accident and emergency incident logs, and geographic risk data.',
    accentHex: '#1D5FA8',
  },
  {
    code: 'PDMD',
    name: 'Planning and Data Management Division',
    shortName: 'Planning & Data Mgmt',
    description:
      'Disaster risk reduction planning references, spatial datasets, and institutional information management.',
    accentHex: '#5E3FA3',
  },
  {
    code: 'DPD',
    name: 'Disaster Preparedness Division',
    shortName: 'Disaster Preparedness',
    description:
      'Preparedness reference materials, community training resources, and barangay readiness frameworks.',
    accentHex: '#2F6F29',
  },
  {
    code: 'ROD',
    name: 'Response Operations Division',
    shortName: 'Response Operations',
    description:
      'Emergency response operations records, field coordination protocols, and incident dispatch documentation.',
    accentHex: '#A84A14',
  },
];

export const DIVISION_MAP: Record<DivisionCode, DivisionInfo> = DIVISIONS.reduce(
  (acc, div) => {
    acc[div.code] = div;
    return acc;
  },
  {} as Record<DivisionCode, DivisionInfo>
);

export function formatIcLabel(icNumber: string): string {
  const cleaned = icNumber.trim();
  if (!cleaned) return 'Unassigned';
  return cleaned.startsWith('[') ? cleaned : `IC-${cleaned}`;
}

export function getStatusTextClass(status: RecordStatus): string {
  switch (status) {
    case 'Endorsed':
      return 'text-[#166534]';
    case 'Validation':
      return 'text-[#1E40AF]';
    case 'Cancelled':
      return 'text-[#991B1B]';
  }
}

export function getSensitivityTextClass(level: SensitivityLevel): string {
  switch (level) {
    case 'public':
      return 'text-[#166534]';
    case 'restricted':
      return 'text-[#92400E]';
    case 'confidential':
      return 'text-[#991B1B]';
  }
}

export function getUniqueInstitutions(
  records: Array<{ institutionShort: string }>
): string[] {
  return Array.from(
    new Set(records.map((r) => r.institutionShort).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));
}

export function getResearcherCounts(
  records: Array<{ researchers: string[] }>
): Array<{ name: string; count: number }> {
  const tally = new Map<string, number>();
  records.forEach((record) => {
    record.researchers.forEach((name) => {
      tally.set(name, (tally.get(name) ?? 0) + 1);
    });
  });
  return Array.from(tally.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function sanitizeHttpsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    // Strip common tracking query params like fbclid
    parsed.searchParams.delete('fbclid');
    return parsed.toString().slice(0, FIELD_LIMITS.URL_MAX);
  } catch {
    return '';
  }
}

export function extractDriveFolderId(url: string): string {
  const match = url.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (match) return match[1].slice(0, 128);
  const idMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch) return idMatch[1].slice(0, 128);
  return '';
}

export function slugifyRecordId(seed: string): string {
  const cleaned = seed
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `rec-${Date.now()}`;
}

export function parseCsvLine(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else if (ch !== '\r') {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) rows.push(row);
  return rows;
}

const MONTH_MAP: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

export function toIsoDate(label: string): string {
  const m = label.trim().match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{2,4})$/);
  if (m) {
    const day = m[1].padStart(2, '0');
    const month = MONTH_MAP[m[2].toLowerCase()] ?? '01';
    const year = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${year}-${month}-${day}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(label.trim())) return label.trim();
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function deriveInstitutionShort(full: string): string {
  const paren = full.match(/\(([A-Z0-9]{2,8})\)/);
  if (paren) {
    if (/graduate school/i.test(full)) return `${paren[1]} Graduate School`.slice(0, 40);
    return paren[1].slice(0, 40);
  }
  if (/merchant marine academy of caraga/i.test(full)) return 'MMAC';
  return full.slice(0, 40);
}

export function parseDivisionsFromAction(actionTaken: string): DivisionCode[] {
  const found: DivisionCode[] = [];
  (['HMD', 'PDMD', 'DPD', 'ROD'] as DivisionCode[]).forEach((code) => {
    if (new RegExp(`\\b${code}\\b`, 'i').test(actionTaken)) found.push(code);
  });
  return found;
}

export function parseStatusFromAction(actionTaken: string): RecordStatus {
  if (/cancel/i.test(actionTaken)) return 'Cancelled';
  if (/validat/i.test(actionTaken)) return 'Validation';
  return 'Endorsed';
}

export function parseResearchersCell(raw: string): string[] {
  return raw
    .split(/\r?\n|;/)
    .map((part) => part.replace(/^[\s\-•]+/, '').replace(/\s*\.\s*/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, FIELD_LIMITS.RESEARCHERS_MAX)
    .map((name) => name.slice(0, FIELD_LIMITS.NAME_MAX));
}

function escapeCsvCell(value: string): string {
  if (value.includes('"') || value.includes(',') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportSensitiveRecordsToCsv(records: SensitiveRecord[]): void {
  const header = [
    'Date Received',
    'IC - Number',
    'Route Description',
    'Researcher',
    'Institution of Researcher',
    'Research Title',
    'CDRRMD Actions Taken',
    'Sensitivity',
    'Published',
    'File',
  ];
  const rows = records.map((r) => [
    r.dateReceived,
    r.icNumber,
    r.routeDescription,
    r.researchers.join('; '),
    r.institution,
    r.hasFormalTitle ? r.title : '-',
    r.actionTaken,
    r.sensitivity,
    r.publishedToPublic ? 'Yes' : 'No',
    r.fileName,
  ]);
  const csv = [header, ...rows]
    .map((line) => line.map(escapeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cdrrmd-internal-tracker.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
