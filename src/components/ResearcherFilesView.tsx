import { useEffect, useState, type FormEvent } from 'react';
import {
  collection,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import { ArrowUpRight, FileText, FolderLock, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { OperationType, db, handleFirestoreError } from '../firebase';
import { FIELD_LIMITS, type SharedGrant } from '../data/libraryData';

export function ResearcherFilesView() {
  const {
    authReady,
    user,
    isAdmin,
    authError,
    profile,
    signInWithGoogle,
    updateResearcherProfile,
  } = useAuth();

  const [grants, setGrants] = useState<SharedGrant[]>([]);
  const [loading, setLoading] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [institution, setInstitution] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName ?? '');
    setInstitution(profile?.institution ?? '');
  }, [profile]);

  const emailLower = user?.email?.toLowerCase() ?? '';
  const emailVerified = Boolean(user?.emailVerified);

  useEffect(() => {
    if (!authReady || !user || !emailLower || !emailVerified) {
      setGrants([]);
      return;
    }

    let cancelled = false;
    const loadGrants = async () => {
      setLoading(true);
      const path = 'sharedGrants';
      try {
        const q = query(
          collection(db, path),
          where('researcherEmail', '==', emailLower),
          limit(50)
        );
        const snap = await getDocs(q);
        if (!cancelled) {
          const rows: SharedGrant[] = snap.docs.map((d) => {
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
          });
          setGrants(rows);
        }
      } catch (err) {
        if (!cancelled) handleFirestoreError(err, OperationType.LIST, path);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadGrants();
    return () => {
      cancelled = true;
    };
  }, [authReady, emailLower, emailVerified, user]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      await updateResearcherProfile(displayName, institution);
      setProfileSaved(true);
      window.setTimeout(() => setProfileSaved(false), 2200);
    } finally {
      setSavingProfile(false);
    }
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-[#64748B]">
        Checking account session…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded border border-[#E2E6EC] bg-white px-6 py-12 text-center sm:px-10">
          <FolderLock className="mx-auto h-8 w-8 text-[#0F2A43]" />
          <h2 className="mt-4 font-serif text-2xl font-semibold text-[#0F2A43]">
            Sign In to View Shared Files
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#475569]">
            Sensitive department files and request attachments are private. Sign in with
            the Google account registered on your request to see documents explicitly
            shared with you by CDRRMD staff.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="mt-6 inline-flex items-center gap-2 rounded bg-[#0F2A43] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E4F8A]"
          >
            <LogIn className="h-4 w-4" />
            Sign In with Google
          </button>
          {authError && (
            <p className="mt-3 text-xs text-[#991B1B]">{authError}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#E2E6EC] pb-5">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#64748B]">
          {isAdmin ? 'Admin Account' : 'Researcher Account'} &middot; {emailLower}
        </p>
        <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0F2A43] sm:text-3xl">
          My Shared Files
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-[#475569]">
          Documents listed here were specifically granted to your verified Google email
          address by department administrators.
        </p>
      </div>

      {/* Shared grants list */}
      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded border border-[#E2E6EC] bg-white"
              />
            ))}
          </div>
        ) : grants.length > 0 ? (
          <div className="divide-y divide-[#E2E6EC] rounded border border-[#E2E6EC] bg-white">
            {grants.map((grant) => (
              <div
                key={grant.id}
                className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#0F2A43]" />
                  <div className="min-w-0">
                    <p className="font-serif text-base font-semibold text-[#0F2A43]">
                      {grant.recordTitle}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#475569]">
                      {grant.fileLabel || 'Shared document'}
                    </p>
                    {grant.note && (
                      <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                        {grant.note}
                      </p>
                    )}
                  </div>
                </div>

                {grant.fileUrl ? (
                  <a
                    href={grant.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 self-start whitespace-nowrap rounded bg-[#0F2A43] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E4F8A] sm:self-auto"
                  >
                    Open File
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-[#64748B]">Reference only</span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded border border-dashed border-[#CBD2DC] bg-white px-6 py-10 text-center">
            <p className="font-serif text-lg font-semibold text-[#0F2A43]">
              No documents shared with your account yet
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#64748B]">
              When CDRRMD staff grant access to a file for{' '}
              <span className="font-mono text-xs text-[#0F2A43]">{emailLower}</span>, it
              will appear here automatically.
            </p>
          </div>
        )}
      </div>

      {/* Private Researcher Profile */}
      <div className="mt-10 rounded border border-[#E2E6EC] bg-white p-5 sm:p-6">
        <h3 className="font-serif text-lg font-semibold text-[#0F2A43]">
          My Profile
        </h3>
        <p className="mt-1 text-xs text-[#64748B]">
          Only you and department administrators can view this profile.
        </p>

        <form onSubmit={(e) => void handleSaveProfile(e)} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="researcher-name"
              className="block text-xs font-medium uppercase tracking-wider text-[#64748B]"
            >
              Full Name
            </label>
            <input
              id="researcher-name"
              type="text"
              required
              maxLength={FIELD_LIMITS.NAME_MAX}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 w-full rounded border border-[#CBD2DC] bg-white px-3 py-2 text-sm text-[#0F2A43]"
            />
          </div>

          <div>
            <label
              htmlFor="researcher-institution"
              className="block text-xs font-medium uppercase tracking-wider text-[#64748B]"
            >
              Institution / Affiliation
            </label>
            <input
              id="researcher-institution"
              type="text"
              maxLength={FIELD_LIMITS.INSTITUTION_MAX}
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="e.g., Caraga State University"
              className="mt-1.5 w-full rounded border border-[#CBD2DC] bg-white px-3 py-2 text-sm text-[#0F2A43]"
            />
          </div>

          <div className="flex items-center gap-3 sm:col-span-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded bg-[#0F2A43] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E4F8A] disabled:opacity-60"
            >
              {savingProfile ? 'Saving…' : 'Save Profile'}
            </button>
            {profileSaved && (
              <span className="text-xs font-medium text-[#166534]">Saved</span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
