import { useCallback, useEffect, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import {
  type AppView,
  type DivisionCode,
  type PublicRecord,
} from './data/libraryData';
import { STARTER_PUBLIC_RECORDS } from './data/starterCatalog';
import { AuthProvider, useAuth } from './context/AuthContext';
import { OperationType, db, handleFirestoreError } from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HeroOverview } from './components/HeroOverview';
import { ResearchLibraryView } from './components/ResearchLibraryView';
import { ResearcherFilesView } from './components/ResearcherFilesView';
import { AdminWorkspaceView } from './components/AdminWorkspaceView';
import { JotformView } from './components/JotformView';
import { GuideView } from './components/GuideView';
import { RecordDetailModal } from './components/RecordDetailModal';
import { Footer } from './components/Footer';

function PortalShell() {
  const { isAdmin } = useAuth();
  const [activeView, setActiveView] = useState<AppView>('library');
  const [selectedDivision, setSelectedDivision] = useState<
    'ALL' | 'VALIDATION' | DivisionCode
  >('ALL');
  const [selectedRecord, setSelectedRecord] = useState<PublicRecord | null>(null);
  const [publicRecords, setPublicRecords] = useState<PublicRecord[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);

  const loadPublicRecords = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const q = query(
        collection(db, 'publicRecords'),
        where('status', 'in', ['Endorsed', 'Validation']),
        limit(100)
      );
      const snap = await getDocs(q);
      const rows: PublicRecord[] = snap.docs.map((d) => {
        const data = d.data() as Omit<PublicRecord, 'id'>;
        return {
          id: d.id,
          title: data.title ?? '',
          summary: data.summary ?? '',
          researchers: Array.isArray(data.researchers) ? data.researchers : [],
          institution: data.institution ?? '',
          institutionShort: data.institutionShort ?? '',
          divisions: Array.isArray(data.divisions) ? data.divisions : [],
          status: data.status === 'Validation' ? 'Validation' : 'Endorsed',
          dateReceived: data.dateReceived ?? '',
          isoDate: data.isoDate ?? '2026-01-01',
        };
      });
      if (rows.length > 0) {
        setPublicRecords(rows);
      } else {
        setPublicRecords(STARTER_PUBLIC_RECORDS);
      }
    } catch (err) {
      setPublicRecords(STARTER_PUBLIC_RECORDS);
      handleFirestoreError(err, OperationType.LIST, 'publicRecords');
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicRecords();
  }, [loadPublicRecords]);

  // If a signed-in admin signs out while on the admin tab, return to public library
  useEffect(() => {
    if (activeView === 'admin' && !isAdmin) {
      setActiveView('library');
    }
  }, [activeView, isAdmin]);

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBrowseDivision = (code: DivisionCode) => {
    setSelectedDivision(code);
    setActiveView('library');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FB] text-[#0F2A43]">
      <Header activeView={activeView} onSelectView={handleNavigate} />

      <main className="flex-1">
        <ErrorBoundary>
          {activeView === 'library' && (
            <>
              <HeroOverview records={publicRecords} onNavigate={handleNavigate} />
              <ResearchLibraryView
                records={publicRecords}
                loading={loadingPublic}
                selectedDivision={selectedDivision}
                onSelectDivision={setSelectedDivision}
                onSelectRecord={setSelectedRecord}
                onOpenSubmit={() => handleNavigate('submit')}
              />
            </>
          )}

          {activeView === 'my-files' && <ResearcherFilesView />}

          {activeView === 'submit' && <JotformView />}

          {activeView === 'guide' && (
            <GuideView
              records={publicRecords}
              onBrowseDivision={handleBrowseDivision}
              onNavigate={handleNavigate}
            />
          )}

          {activeView === 'admin' && (
            <AdminWorkspaceView onPublicCatalogChanged={() => void loadPublicRecords()} />
          )}
        </ErrorBoundary>
      </main>

      <Footer onNavigate={handleNavigate} />

      <RecordDetailModal
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
        onOpenMyFiles={() => handleNavigate('my-files')}
        onOpenSubmit={() => handleNavigate('submit')}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PortalShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
