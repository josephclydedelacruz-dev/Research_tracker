import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowUpRight,
  Download,
  LayoutGrid,
  List,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  FIELD_LIMITS,
  deriveInstitutionShort,
  exportSensitiveRecordsToCsv,
  extractDriveFolderId,
  formatIcLabel,
  getSensitivityTextClass,
  getStatusTextClass,
  parseCsvLine,
  parseDivisionsFromAction,
  parseResearchersCell,
  parseStatusFromAction,
  sanitizeHttpsUrl,
  slugifyRecordId,
  toIsoDate,
  type PrivateRepositorySettings,
  type SensitiveRecord,
  type SharedGrant,
} from '../data/libraryData';
import { STARTER_PUBLIC_RECORDS } from '../data/starterCatalog';
import { AdminRecordModal, type AdminRecordDraft } from './AdminRecordModal';

type AdminTab = 'tracker' | 'drive' | 'grants' | 'staff';

interface AdminStaffRow {
  uid: string;
  email: string;
  displayName: string;
}

interface AdminWorkspaceViewProps {
  onPublicCatalogChanged: () => void;
}

export function AdminWorkspaceView({ onPublicCatalogChanged }: AdminWorkspaceViewProps) {
  const { authReady, user, isAdmin, isBootstrappedAdmin } = useAuth();
  const [tab, setTab] = useState<AdminTab>('tracker');

  // Sensitive tracker state
  const [records, setRecords] = useState<SensitiveRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<SensitiveRecord | null>(null);
  const [importStatus, setImportStatus] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Private Drive repository state
  const [repoSettings, setRepoSettings] = useState<PrivateRepositorySettings>({
    driveFolderUrl: '',
    driveFolderId: '',
    seedCompleted: false,
  });
  const [driveUrlInput, setDriveUrlInput] = useState('');
  const [driveLayout, setDriveLayout] = useState<'list' | 'grid'>('list');
  const [frameKey, setFrameKey] = useState(0);
  const [driveMsg, setDriveMsg] = useState('');
  const [savingDrive, setSavingDrive] = useState(false);

  // Shared grants state
  const [grants, setGrants] = useState<SharedGrant[]>([]);
  const [grantRecordId, setGrantRecordId] = useState('');
  const [grantEmail, setGrantEmail] = useState('');
  const [grantLabel, setGrantLabel] = useState('');
  const [grantUrl, setGrantUrl] = useState('');
  const [grantNote, setGrantNote] = useState('');
  const [grantMsg, setGrantMsg] = useState('');
  const [savingGrant, setSavingGrant] = useState(false);

  // Staff admin allowlist state
  const [staffAdmins, setStaffAdmins] = useState<AdminStaffRow[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [staffMsg, setStaffMsg] = useState('');

  const loadAdminData = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    setLoadingRecords(true);

    try {
      const recSnap = await getDocs(
        query(collection(db, 'sensitiveRecords'), limit(100))
      );
      const loadedRecords: SensitiveRecord[] = recSnap.docs.map((d) => {
        const data = d.data() as Omit<SensitiveRecord, 'id'>;
        return {
          id: d.id,
          icNumber: data.icNumber ?? '',
          dateReceived: data.dateReceived ?? '',
          isoDate: data.isoDate ?? '2026-01-01',
          title: data.title ?? '',
          hasFormalTitle: Boolean(data.hasFormalTitle),
          routeDescription: data.routeDescription ?? '',
          researchers: Array.isArray(data.researchers) ? data.researchers : [],
          institution: data.institution ?? '',
          institutionShort: data.institutionShort ?? '',
          divisions: Array.isArray(data.divisions) ? data.divisions : [],
          actionTaken: data.actionTaken ?? '',
          status: data.status ?? 'Endorsed',
          sensitivity: data.sensitivity ?? 'restricted',
          fileName: data.fileName ?? '',
          fileUrl: data.fileUrl ?? '',
          internalNotes: data.internalNotes ?? '',
          publishedToPublic: Boolean(data.publishedToPublic),
          createdByUid: data.createdByUid,
        };
      });
      loadedRecords.sort(
        (a, b) =>
          b.isoDate.localeCompare(a.isoDate) ||
          b.icNumber.localeCompare(a.icNumber)
      );
      setRecords(loadedRecords);
      if (loadedRecords.length > 0 && !grantRecordId) {
        setGrantRecordId(loadedRecords[0].id);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'sensitiveRecords');
    }

    try {
      const repoSnap = await getDoc(doc(db, 'privateSettings', 'repository'));
      if (repoSnap.exists()) {
        const data = repoSnap.data() as PrivateRepositorySettings;
        setRepoSettings({
          driveFolderUrl: data.driveFolderUrl ?? '',
          driveFolderId: data.driveFolderId ?? '',
          seedCompleted: Boolean(data.seedCompleted),
        });
        setDriveUrlInput(data.driveFolderUrl ?? '');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'privateSettings/repository');
    }

    try {
      const grantSnap = await getDocs(
        query(collection(db, 'sharedGrants'), limit(100))
      );
      setGrants(
        grantSnap.docs.map((d) => {
          const data = d.data() as Omit<SharedGrant, 'id'>;
          return {
            id: d.id,
            recordId: data.recordId,
            recordTitle: data.recordTitle,
            researcherEmail: data.researcherEmail,
            fileLabel: data.fileLabel,
            fileUrl: data.fileUrl,
            note: data.note,
            grantedByUid: data.grantedByUid,
          };
        })
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'sharedGrants');
    }

    if (isBootstrappedAdmin) {
      try {
        const adminSnap = await getDocs(
          query(collection(db, 'admins'), limit(50))
        );
        setStaffAdmins(
          adminSnap.docs.map((d) => {
            const data = d.data() as { email?: string; displayName?: string };
            return {
              uid: d.id,
              email: data.email ?? '',
              displayName: data.displayName ?? '',
            };
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'admins');
      }
    }

    setLoadingRecords(false);
  }, [authReady, grantRecordId, isAdmin, isBootstrappedAdmin, user]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records;
    return records.filter((r) =>
      [
        r.icNumber,
        r.dateReceived,
        r.title,
        r.routeDescription,
        r.institution,
        r.actionTaken,
        r.sensitivity,
        r.fileName,
        ...r.researchers,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [records, searchQuery]);

  const handleSaveRecord = async (draft: AdminRecordDraft) => {
    if (!user) return;
    const recordId = draft.id || `rec-${Date.now()}`;
    const sensitiveRef = doc(db, 'sensitiveRecords', recordId);
    const publicRef = doc(db, 'publicRecords', recordId);
    const isUpdate = Boolean(draft.id);

    try {
      if (isUpdate) {
        await updateDoc(sensitiveRef, {
          icNumber: draft.icNumber,
          dateReceived: draft.dateReceived,
          isoDate: draft.isoDate,
          title: draft.title,
          hasFormalTitle: draft.hasFormalTitle,
          routeDescription: draft.routeDescription,
          researchers: draft.researchers,
          institution: draft.institution,
          institutionShort: draft.institutionShort,
          divisions: draft.divisions,
          actionTaken: draft.actionTaken,
          status: draft.status,
          sensitivity: draft.sensitivity,
          fileName: draft.fileName,
          fileUrl: draft.fileUrl,
          internalNotes: draft.internalNotes,
          publishedToPublic: draft.publishedToPublic,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(sensitiveRef, {
          icNumber: draft.icNumber,
          dateReceived: draft.dateReceived,
          isoDate: draft.isoDate,
          title: draft.title,
          hasFormalTitle: draft.hasFormalTitle,
          routeDescription: draft.routeDescription,
          researchers: draft.researchers,
          institution: draft.institution,
          institutionShort: draft.institutionShort,
          divisions: draft.divisions,
          actionTaken: draft.actionTaken,
          status: draft.status,
          sensitivity: draft.sensitivity,
          fileName: draft.fileName,
          fileUrl: draft.fileUrl,
          internalNotes: draft.internalNotes,
          publishedToPublic: draft.publishedToPublic,
          createdByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      if (draft.publishedToPublic && draft.status !== 'Cancelled') {
        const existingPub = await getDoc(publicRef);
        if (existingPub.exists()) {
          await updateDoc(publicRef, {
            title: draft.title,
            summary: draft.routeDescription.slice(0, FIELD_LIMITS.SUMMARY_MAX),
            researchers: draft.researchers,
            institution: draft.institution,
            institutionShort: draft.institutionShort,
            divisions: draft.divisions,
            status: draft.status,
            dateReceived: draft.dateReceived,
            isoDate: draft.isoDate,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(publicRef, {
            title: draft.title,
            summary: draft.routeDescription.slice(0, FIELD_LIMITS.SUMMARY_MAX),
            researchers: draft.researchers,
            institution: draft.institution,
            institutionShort: draft.institutionShort,
            divisions: draft.divisions,
            status: draft.status,
            dateReceived: draft.dateReceived,
            isoDate: draft.isoDate,
            createdByUid: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } else {
        const existingPub = await getDoc(publicRef);
        if (existingPub.exists()) {
          await deleteDoc(publicRef);
        }
      }

      await loadAdminData();
      onPublicCatalogChanged();
    } catch (err) {
      handleFirestoreError(
        err,
        isUpdate ? OperationType.UPDATE : OperationType.CREATE,
        `sensitiveRecords/${recordId}`
      );
    }
  };

  const handleDeleteRecord = async (recordId: string) => {
    try {
      await deleteDoc(doc(db, 'sensitiveRecords', recordId));
      const existingPub = await getDoc(doc(db, 'publicRecords', recordId));
      if (existingPub.exists()) {
        await deleteDoc(doc(db, 'publicRecords', recordId));
      }
      await loadAdminData();
      onPublicCatalogChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `sensitiveRecords/${recordId}`);
    }
  };

  const handleCsvImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setImportStatus('Importing CSV records into Admin-only storage…');

    try {
      const text = await file.text();
      const rows = parseCsvLine(text);
      if (rows.length < 2) {
        setImportStatus('CSV file appears empty or missing data rows.');
        return;
      }

      const dataRows = rows.slice(1).slice(0, 50);
      const batch = writeBatch(db);
      let imported = 0;

      dataRows.forEach((cols, index) => {
        const [
          dateReceivedRaw = '',
          icRaw = '',
          routeRaw = '',
          researcherRaw = '',
          institutionRaw = '',
          titleRaw = '',
          actionRaw = '',
          fileNameRaw = '',
        ] = cols;

        const cleanTitle =
          titleRaw && titleRaw !== '-'
            ? titleRaw.slice(0, FIELD_LIMITS.TITLE_MAX)
            : (routeRaw || `Untitled Request ${index + 1}`).slice(
                0,
                FIELD_LIMITS.TITLE_MAX
              );
        const status = parseStatusFromAction(actionRaw);
        const recId = slugifyRecordId(
          `imp-${icRaw || index}-${toIsoDate(dateReceivedRaw)}-${index}`
        );

        batch.set(doc(db, 'sensitiveRecords', recId), {
          icNumber: icRaw.slice(0, FIELD_LIMITS.IC_MAX),
          dateReceived: (dateReceivedRaw || 'Undated').slice(0, FIELD_LIMITS.DATE_MAX),
          isoDate: toIsoDate(dateReceivedRaw),
          title: cleanTitle,
          hasFormalTitle: Boolean(titleRaw && titleRaw !== '-'),
          routeDescription: routeRaw.slice(0, FIELD_LIMITS.ROUTE_MAX),
          researchers: parseResearchersCell(researcherRaw),
          institution: institutionRaw.slice(0, FIELD_LIMITS.INSTITUTION_MAX),
          institutionShort: deriveInstitutionShort(institutionRaw),
          divisions: parseDivisionsFromAction(actionRaw),
          actionTaken: actionRaw.slice(0, FIELD_LIMITS.ACTION_MAX),
          status,
          sensitivity: status === 'Cancelled' ? 'confidential' : 'restricted',
          fileName: fileNameRaw.slice(0, FIELD_LIMITS.FILENAME_MAX),
          fileUrl: '',
          internalNotes: '',
          publishedToPublic: false,
          createdByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        imported += 1;
      });

      await batch.commit();
      setImportStatus(
        `Imported ${imported} private records. None are public until you approve and publish them.`
      );
      await loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'sensitiveRecords');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handlePublishStarterCatalog = async () => {
    if (!user) return;
    setImportStatus('Publishing sanitized recent studies to the public Library…');
    try {
      const existingSnap = await getDocs(
        query(collection(db, 'publicRecords'), limit(100))
      );
      const existingIds = new Set(existingSnap.docs.map((d) => d.id));
      const toCreate = STARTER_PUBLIC_RECORDS.filter((r) => !existingIds.has(r.id));

      if (toCreate.length === 0) {
        setImportStatus('All 8 recent sanitized studies are already published.');
        onPublicCatalogChanged();
        return;
      }

      const batch = writeBatch(db);
      toCreate.forEach((rec) => {
        batch.set(doc(db, 'publicRecords', rec.id), {
          title: rec.title,
          summary: rec.summary,
          researchers: rec.researchers,
          institution: rec.institution,
          institutionShort: rec.institutionShort,
          divisions: rec.divisions,
          status: rec.status,
          dateReceived: rec.dateReceived,
          isoDate: rec.isoDate,
          createdByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      setImportStatus(
        `Published ${toCreate.length} sanitized studies to Firestore public catalog.`
      );
      onPublicCatalogChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'publicRecords');
    }
  };

  const handleSaveDriveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setDriveMsg('');
    const sanitized = driveUrlInput.trim() ? sanitizeHttpsUrl(driveUrlInput) : '';
    if (driveUrlInput.trim() && !sanitized) {
      setDriveMsg('Please enter a valid https:// Google Drive folder link.');
      return;
    }
    const folderId = sanitized ? extractDriveFolderId(sanitized) : '';
    setSavingDrive(true);
    try {
      const ref = doc(db, 'privateSettings', 'repository');
      const existingSnap = await getDoc(ref);
      const payload = {
        driveFolderUrl: sanitized,
        driveFolderId: folderId,
        seedCompleted: repoSettings.seedCompleted,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      };
      if (existingSnap.exists()) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, payload);
      }
      setRepoSettings({
        driveFolderUrl: sanitized,
        driveFolderId: folderId,
        seedCompleted: repoSettings.seedCompleted,
      });
      setDriveUrlInput(sanitized);
      setDriveMsg('Saved private Drive repository settings.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'privateSettings/repository');
    } finally {
      setSavingDrive(false);
    }
  };

  const handleCreateGrant = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setGrantMsg('');
    const target = records.find((r) => r.id === grantRecordId);
    const emailLower = grantEmail.trim().toLowerCase();
    if (!target) {
      setGrantMsg('Select an existing internal record first.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailLower)) {
      setGrantMsg('Enter a valid researcher email address.');
      return;
    }
    const safeUrl = grantUrl.trim() ? sanitizeHttpsUrl(grantUrl) : '';
    if (grantUrl.trim() && !safeUrl) {
      setGrantMsg('Shared file URL must start with https://');
      return;
    }

    setSavingGrant(true);
    const grantId = `grant-${Date.now()}`;
    try {
      await setDoc(doc(db, 'sharedGrants', grantId), {
        recordId: target.id,
        recordTitle: target.title.slice(0, FIELD_LIMITS.TITLE_MAX),
        researcherEmail: emailLower.slice(0, FIELD_LIMITS.EMAIL_MAX),
        fileLabel: (grantLabel.trim() || target.fileName || 'Approved document').slice(
          0,
          200
        ),
        fileUrl: safeUrl,
        note: grantNote.trim().slice(0, 500),
        grantedByUid: user.uid,
        createdAt: serverTimestamp(),
      });
      setGrantEmail('');
      setGrantLabel('');
      setGrantUrl('');
      setGrantNote('');
      setGrantMsg(`Shared access granted to ${emailLower}.`);
      await loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `sharedGrants/${grantId}`);
    } finally {
      setSavingGrant(false);
    }
  };

  const handleRevokeGrant = async (grantId: string) => {
    try {
      await deleteDoc(doc(db, 'sharedGrants', grantId));
      await loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `sharedGrants/${grantId}`);
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !isBootstrappedAdmin) return;
    setStaffMsg('');
    const uid = newAdminUid.trim();
    const email = newAdminEmail.trim().toLowerCase();
    const displayName = newAdminName.trim();
    if (!/^[a-zA-Z0-9_-]{4,128}$/.test(uid)) {
      setStaffMsg('Enter a valid Firebase Auth UID (letters, numbers, _ or -).');
      return;
    }
    try {
      await setDoc(doc(db, 'admins', uid), {
        email,
        displayName: displayName.slice(0, FIELD_LIMITS.NAME_MAX),
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      setStaffMsg('Staff admin access added.');
      await loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `admins/${uid}`);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    if (!isBootstrappedAdmin) return;
    try {
      await deleteDoc(doc(db, 'admins', uid));
      await loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `admins/${uid}`);
    }
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-[#64748B]">
        Verifying permissions…
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Lock className="mx-auto h-8 w-8 text-[#991B1B]" />
        <h2 className="mt-4 font-serif text-2xl font-semibold text-[#0F2A43]">
          Admin Access Required
        </h2>
        <p className="mt-2 text-sm text-[#475569]">
          This workspace holds sensitive CDRRMD files, IC control numbers, and the
          private Google Drive repository. Only verified department administrators may
          open it.
        </p>
      </div>
    );
  }

  const embedDriveUrl = repoSettings.driveFolderId
    ? `https://drive.google.com/embeddedfolderview?id=${repoSettings.driveFolderId}#${driveLayout}`
    : '';

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'tracker', label: `Internal Tracker (${records.length})` },
    { id: 'drive', label: 'Drive Repository' },
    { id: 'grants', label: `Shared Access (${grants.length})` },
    ...(isBootstrappedAdmin ? [{ id: 'staff' as AdminTab, label: 'Staff Access' }] : []),
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#E2E6EC] pb-5">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#64748B]">
          Admin Workspace &middot; Restricted Access
        </p>
        <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0F2A43] sm:text-3xl">
          Department Records &amp; Access Control
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-[#475569]">
          Everything in this workspace is protected by server-enforced Firestore rules.
          Public visitors and researchers cannot read internal records, filenames, or
          your Google Drive repository settings.
        </p>

        <div className="mt-5 flex flex-wrap gap-1 border-b border-[#E2E6EC]">
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative whitespace-nowrap px-4 py-2.5 text-sm font-medium transition-colors ${
                  active ? 'text-[#0F2A43]' : 'text-[#64748B] hover:text-[#0F2A43]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#0F2A43]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Internal Tracker */}
      {tab === 'tracker' && (
        <div className="mt-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 md:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search IC, title, researcher, or filename"
                aria-label="Search internal tracker"
                className="w-full rounded border border-[#CBD2DC] bg-white py-2 pl-9 pr-3 text-sm text-[#0F2A43]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => void handleCsvImport(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => void handlePublishStarterCatalog()}
                className="inline-flex items-center gap-1.5 rounded border border-[#CBD2DC] bg-white px-3 py-2 text-xs font-medium text-[#0F2A43] hover:bg-[#F1F4F8]"
              >
                <Plus className="h-3.5 w-3.5" />
                Publish Recent (8)
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded border border-[#CBD2DC] bg-white px-3 py-2 text-xs font-medium text-[#0F2A43] hover:bg-[#F1F4F8]"
              >
                <Upload className="h-3.5 w-3.5" />
                Import CSV
              </button>
              <button
                type="button"
                onClick={() => exportSensitiveRecordsToCsv(filteredRecords)}
                disabled={filteredRecords.length === 0}
                className="inline-flex items-center gap-1.5 rounded border border-[#CBD2DC] bg-white px-3 py-2 text-xs font-medium text-[#0F2A43] hover:bg-[#F1F4F8] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingRecord(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded bg-[#0F2A43] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E4F8A]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Record
              </button>
            </div>
          </div>

          {importStatus && (
            <p className="mt-3 text-xs font-medium text-[#1E4F8A]">{importStatus}</p>
          )}

          <div className="mt-4 overflow-x-auto rounded border border-[#E2E6EC] bg-white">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-xs font-medium uppercase tracking-wider text-[#475569]">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">IC No.</th>
                  <th className="px-4 py-3">Title &amp; File</th>
                  <th className="px-4 py-3">Researcher(s)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Sensitivity</th>
                  <th className="px-4 py-3">Public</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC]">
                {loadingRecords ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm text-[#64748B]">
                      Loading protected records…
                    </td>
                  </tr>
                ) : filteredRecords.length > 0 ? (
                  filteredRecords.map((rec) => (
                    <tr
                      key={rec.id}
                      onClick={() => {
                        setEditingRecord(rec);
                        setModalOpen(true);
                      }}
                      className="cursor-pointer transition-colors hover:bg-[#F8F9FB]"
                    >
                      <td className="px-4 py-3 align-top font-mono text-xs whitespace-nowrap text-[#475569] tabular-nums">
                        {rec.dateReceived}
                      </td>
                      <td className="px-4 py-3 align-top font-mono text-xs font-medium whitespace-nowrap text-[#0F2A43] tabular-nums">
                        {formatIcLabel(rec.icNumber)}
                      </td>
                      <td className="max-w-sm px-4 py-3 align-top">
                        <p className="font-medium text-[#0F2A43]">{rec.title}</p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-[#64748B]">
                          {rec.fileName || 'No filename logged'}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-top text-xs text-[#334155]">
                        {rec.researchers.join(', ') || '—'}
                      </td>
                      <td className="px-4 py-3 align-top text-xs font-medium">
                        <span className={getStatusTextClass(rec.status)}>
                          {rec.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top text-xs font-medium capitalize">
                        <span className={getSensitivityTextClass(rec.sensitivity)}>
                          {rec.sensitivity}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top text-xs text-[#475569]">
                        {rec.publishedToPublic ? 'Yes' : 'No'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#64748B]">
                      No records yet. Click <strong>Import CSV</strong> to upload your
                      Research Tracker spreadsheet privately, or <strong>Add Record</strong>.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Private Drive Repository */}
      {tab === 'drive' && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={(e) => void handleSaveDriveSettings(e)}
            className="rounded border border-[#E2E6EC] bg-white p-5"
          >
            <h3 className="font-serif text-lg font-semibold text-[#0F2A43]">
              Private Google Drive Folder Link
            </h3>
            <p className="mt-1 text-xs text-[#475569]">
              Stored strictly in Admin-only Firestore settings. Remember to also set
              your Google Drive folder sharing to <strong>Restricted</strong> inside
              Google Drive so links cannot be opened by unauthorized users.
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                type="url"
                value={driveUrlInput}
                onChange={(e) => setDriveUrlInput(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/YOUR_FOLDER_ID"
                aria-label="Google Drive folder URL"
                className="flex-1 rounded border border-[#CBD2DC] px-3 py-2 font-mono text-xs text-[#0F2A43]"
              />
              <button
                type="submit"
                disabled={savingDrive}
                className="shrink-0 rounded bg-[#0F2A43] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E4F8A] disabled:opacity-60"
              >
                {savingDrive ? 'Saving…' : 'Save Folder'}
              </button>
            </div>
            {driveMsg && (
              <p className="mt-2 text-xs font-medium text-[#1E4F8A]">{driveMsg}</p>
            )}
          </form>

          {embedDriveUrl ? (
            <div className="overflow-hidden rounded border border-[#E2E6EC] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E6EC] bg-[#F8F9FB] px-4 py-2.5">
                <span className="font-mono text-xs text-[#475569]">
                  Folder ID: {repoSettings.driveFolderId}
                </span>
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded border border-[#CBD2DC] bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setDriveLayout('list')}
                      className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-medium ${
                        driveLayout === 'list'
                          ? 'bg-[#0F2A43] text-white'
                          : 'text-[#475569]'
                      }`}
                    >
                      <List className="h-3.5 w-3.5" />
                      List
                    </button>
                    <button
                      type="button"
                      onClick={() => setDriveLayout('grid')}
                      className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-medium ${
                        driveLayout === 'grid'
                          ? 'bg-[#0F2A43] text-white'
                          : 'text-[#475569]'
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      Grid
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFrameKey((k) => k + 1)}
                    className="inline-flex items-center gap-1 rounded border border-[#CBD2DC] bg-white px-2.5 py-1 text-xs font-medium text-[#0F2A43]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh
                  </button>
                  <a
                    href={repoSettings.driveFolderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded bg-[#0F2A43] px-3 py-1 text-xs font-medium text-white hover:bg-[#1E4F8A]"
                  >
                    Open Drive
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
              <iframe
                key={`${driveLayout}-${frameKey}`}
                src={embedDriveUrl}
                title="Private CDRRMD Google Drive Repository"
                className="h-[520px] w-full border-0 bg-white"
                loading="lazy"
              />
            </div>
          ) : (
            <div className="rounded border border-dashed border-[#CBD2DC] bg-white px-6 py-12 text-center text-sm text-[#64748B]">
              Paste your Google Drive folder link above and click <strong>Save Folder</strong> to view it privately here.
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Shared Access Grants */}
      {tab === 'grants' && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={(e) => void handleCreateGrant(e)}
            className="rounded border border-[#E2E6EC] bg-white p-5"
          >
            <h3 className="flex items-center gap-2 font-serif text-lg font-semibold text-[#0F2A43]">
              <Share2 className="h-4 w-4" />
              Share a Specific File with a Researcher
            </h3>
            <p className="mt-1 text-xs text-[#475569]">
              Only the researcher signed in with this exact verified Google email will
              see this item under <strong>My Files</strong>.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
                  Linked Record
                </label>
                <select
                  value={grantRecordId}
                  onChange={(e) => setGrantRecordId(e.target.value)}
                  className="mt-1 w-full rounded border border-[#CBD2DC] bg-white px-3 py-2 text-sm text-[#0F2A43]"
                >
                  <option value="">Select a record…</option>
                  {records.map((r) => (
                    <option key={r.id} value={r.id}>
                      {formatIcLabel(r.icNumber)} — {r.title.slice(0, 60)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
                  Researcher Google Email
                </label>
                <input
                  type="email"
                  required
                  value={grantEmail}
                  onChange={(e) => setGrantEmail(e.target.value)}
                  placeholder="researcher@university.edu.ph"
                  className="mt-1 w-full rounded border border-[#CBD2DC] px-3 py-2 text-sm text-[#0F2A43]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
                  File Label
                </label>
                <input
                  type="text"
                  value={grantLabel}
                  onChange={(e) => setGrantLabel(e.target.value)}
                  placeholder="Approved Hazard Map PDF"
                  className="mt-1 w-full rounded border border-[#CBD2DC] px-3 py-2 text-sm text-[#0F2A43]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
                  Direct File URL (https://)
                </label>
                <input
                  type="url"
                  value={grantUrl}
                  onChange={(e) => setGrantUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/..."
                  className="mt-1 w-full rounded border border-[#CBD2DC] px-3 py-2 font-mono text-xs text-[#0F2A43]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium uppercase tracking-wider text-[#64748B]">
                  Note to Researcher (optional)
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={grantNote}
                  onChange={(e) => setGrantNote(e.target.value)}
                  placeholder="For academic thesis use only; do not redistribute."
                  className="mt-1 w-full rounded border border-[#CBD2DC] px-3 py-2 text-sm text-[#0F2A43]"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={savingGrant || records.length === 0}
                className="rounded bg-[#0F2A43] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E4F8A] disabled:opacity-50"
              >
                {savingGrant ? 'Granting…' : 'Grant Access'}
              </button>
              {grantMsg && (
                <span className="text-xs font-medium text-[#1E4F8A]">{grantMsg}</span>
              )}
            </div>
          </form>

          <div className="divide-y divide-[#E2E6EC] rounded border border-[#E2E6EC] bg-white">
            {grants.length > 0 ? (
              grants.map((g) => (
                <div
                  key={g.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0F2A43]">
                      {g.recordTitle}
                    </p>
                    <p className="mt-0.5 text-xs text-[#475569]">
                      Shared with{' '}
                      <span className="font-mono font-medium text-[#0F2A43]">
                        {g.researcherEmail}
                      </span>{' '}
                      &middot; {g.fileLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRevokeGrant(g.id)}
                    className="inline-flex shrink-0 items-center gap-1 self-start rounded border border-[#FECACA] bg-white px-3 py-1.5 text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2] sm:self-auto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Revoke
                  </button>
                </div>
              ))
            ) : (
              <p className="px-5 py-8 text-center text-sm text-[#64748B]">
                No individual file grants issued yet.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Staff Admin Allowlist (Bootstrapped Owner Only) */}
      {tab === 'staff' && isBootstrappedAdmin && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={(e) => void handleAddAdmin(e)}
            className="rounded border border-[#E2E6EC] bg-white p-5"
          >
            <h3 className="font-serif text-lg font-semibold text-[#0F2A43]">
              Delegate Staff Admin Access
            </h3>
            <p className="mt-1 text-xs text-[#475569]">
              Add trusted department staff by their Firebase Auth UID so they can
              manage the internal tracker and shared grants.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={newAdminUid}
                onChange={(e) => setNewAdminUid(e.target.value)}
                placeholder="Firebase User UID"
                className="rounded border border-[#CBD2DC] px-3 py-2 font-mono text-xs text-[#0F2A43]"
              />
              <input
                type="email"
                required
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="staff@email.com"
                className="rounded border border-[#CBD2DC] px-3 py-2 text-sm text-[#0F2A43]"
              />
              <input
                type="text"
                required
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                placeholder="Full Name"
                className="rounded border border-[#CBD2DC] px-3 py-2 text-sm text-[#0F2A43]"
              />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <button
                type="submit"
                className="rounded bg-[#0F2A43] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E4F8A]"
              >
                Add Staff Admin
              </button>
              {staffMsg && (
                <span className="text-xs font-medium text-[#1E4F8A]">{staffMsg}</span>
              )}
            </div>
          </form>

          <div className="divide-y divide-[#E2E6EC] rounded border border-[#E2E6EC] bg-white">
            <div className="flex items-center justify-between px-5 py-4 text-sm">
              <div>
                <p className="font-semibold text-[#0F2A43]">Owner Account</p>
                <p className="font-mono text-xs text-[#64748B]">{user.email}</p>
              </div>
              <span className="text-xs font-medium text-[#166534]">Primary Admin</span>
            </div>
            {staffAdmins.map((admin) => (
              <div
                key={admin.uid}
                className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0F2A43]">
                    {admin.displayName}
                  </p>
                  <p className="font-mono text-xs text-[#64748B]">
                    {admin.email} &middot; {admin.uid}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemoveAdmin(admin.uid)}
                  className="inline-flex shrink-0 items-center gap-1 self-start rounded border border-[#FECACA] px-3 py-1.5 text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2] sm:self-auto"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <AdminRecordModal
        open={modalOpen}
        record={editingRecord}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveRecord}
        onDelete={handleDeleteRecord}
      />
    </div>
  );
}
