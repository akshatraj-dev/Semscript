import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Cloud, Loader2, LogIn, LogOut } from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import {
  deletePaperFromCloud,
  ensureUserProfile,
  savePaperToCloud,
  subscribeToUserPapers,
  updatePaperChecksInCloud,
} from './services/firestorePapers';
import { TopBar } from './components/TopBar';
import { ExamPaperView } from './components/ExamPaperView';
import { StudyNotesView } from './components/StudyNotesView';
import { SourceStudioView } from './components/SourceStudioView';
import { SavedPapersView } from './components/SavedPapersView';
import { PrintDialog } from './components/PrintDialog';
import { PrintSheet } from './components/PrintSheet';
import { DEFAULT_SAMPLE_PAPER } from './data/samplePapers';
import type { ExamPaper, GenerationRequest, PrintMode, WorkspaceTab } from './types/exam';
import { filterQuestionsByUnit } from './utils/examLogic';

function extractFriendlyError(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed && typeof parsed.error === 'string') {
      return parsed.error;
    }
  } catch {
    // Plain error message
  }
  return raw;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [isLoadingCloud, setIsLoadingCloud] = useState<boolean>(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  const [papers, setPapers] = useState<ExamPaper[]>([DEFAULT_SAMPLE_PAPER]);
  const [activePaperId, setActivePaperId] = useState<string>(DEFAULT_SAMPLE_PAPER.id);
  const [checkedByPaper, setCheckedByPaper] = useState<Record<string, string[]>>({});

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('paper');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [openAnswerIds, setOpenAnswerIds] = useState<Set<string>>(() => new Set());
  const [highlightedQuestionNumber, setHighlightedQuestionNumber] = useState<number | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [printDialogOpen, setPrintDialogOpen] = useState(false);
  const [printMode, setPrintMode] = useState<PrintMode>('questions-only');

  // Track Firebase Auth state
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      setCloudError(null);
      if (!firebaseUser) {
        // Guest preview mode: start with sample paper in memory
        setPapers([DEFAULT_SAMPLE_PAPER]);
        setActivePaperId(DEFAULT_SAMPLE_PAPER.id);
        setCheckedByPaper({});
        setIsLoadingCloud(false);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  // Attach Firestore real-time listener ONLY when auth is ready AND user is signed in
  useEffect(() => {
    if (!authReady || !user) return;

    let isCancelled = false;
    setIsLoadingCloud(true);
    setCloudError(null);

    void ensureUserProfile(user).catch((err) => {
      if (!isCancelled) {
        setCloudError(extractFriendlyError(err, 'Unable to initialize your cloud workspace profile.'));
      }
    });

    const unsubscribePapers = subscribeToUserPapers(
      user.uid,
      ({ papers: cloudPapers, checkedByPaper: cloudChecks }) => {
        if (isCancelled) return;
        setPapers(cloudPapers);
        setCheckedByPaper(cloudChecks);
        setActivePaperId((prev) => {
          if (prev && cloudPapers.some((p) => p.id === prev)) return prev;
          return cloudPapers[0]?.id ?? '';
        });
        setIsLoadingCloud(false);
      },
      (err) => {
        if (isCancelled) return;
        setCloudError(extractFriendlyError(err, 'Unable to sync examination papers from Cloud Firestore.'));
        setIsLoadingCloud(false);
      }
    );

    return () => {
      isCancelled = true;
      unsubscribePapers();
    };
  }, [authReady, user]);

  const activePaper = useMemo(
    () => papers.find((p) => p.id === activePaperId) ?? papers[0] ?? null,
    [papers, activePaperId]
  );

  const activeCheckedSet = useMemo(() => {
    if (!activePaper) return new Set<string>();
    return new Set(checkedByPaper[activePaper.id] ?? []);
  }, [activePaper, checkedByPaper]);

  const handleSignIn = useCallback(async () => {
    setIsSigningIn(true);
    setCloudError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const msg = extractFriendlyError(error, 'Sign-in failed. Please try again.');
      if (!msg.includes('popup-closed-by-user')) {
        setCloudError(msg);
      }
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setCloudError(null);
    try {
      await signOut(auth);
      setOpenAnswerIds(new Set());
      setUnitFilter('all');
    } catch (error: unknown) {
      setCloudError(extractFriendlyError(error, 'Unable to sign out right now.'));
    }
  }, []);

  const handleToggleAnswer = (questionId: string) => {
    setOpenAnswerIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) {
        next.delete(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
  };

  const handleShowAllAnswers = () => {
    if (!activePaper) return;
    const filtered = filterQuestionsByUnit(activePaper.questions, unitFilter);
    setOpenAnswerIds((prev) => {
      const next = new Set(prev);
      for (const q of filtered) {
        next.add(q.id);
      }
      return next;
    });
  };

  const handleHideAllAnswers = () => {
    if (!activePaper) return;
    const filtered = filterQuestionsByUnit(activePaper.questions, unitFilter);
    setOpenAnswerIds((prev) => {
      const next = new Set(prev);
      for (const q of filtered) {
        next.delete(q.id);
      }
      return next;
    });
  };

  const handleToggleCriterion = (criterionId: string) => {
    if (!activePaper) return;
    const paperId = activePaper.id;
    const current = new Set(checkedByPaper[paperId] ?? []);
    if (current.has(criterionId)) {
      current.delete(criterionId);
    } else {
      current.add(criterionId);
    }
    const nextIds = Array.from(current);
    setCheckedByPaper((prev) => ({
      ...prev,
      [paperId]: nextIds,
    }));

    if (user) {
      void updatePaperChecksInCloud(user.uid, paperId, nextIds).catch((err) => {
        setCloudError(extractFriendlyError(err, 'Could not save self-check progress to Cloud Firestore.'));
      });
    }
  };

  const handleResetSelfCheck = () => {
    if (!activePaper) return;
    const paperId = activePaper.id;
    setCheckedByPaper((prev) => ({
      ...prev,
      [paperId]: [],
    }));
    if (user) {
      void updatePaperChecksInCloud(user.uid, paperId, []).catch((err) => {
        setCloudError(extractFriendlyError(err, 'Could not reset self-check progress in Cloud Firestore.'));
      });
    }
  };

  const handleJumpToQuestion = (questionNumber: number) => {
    setUnitFilter('all');
    setActiveTab('paper');
    setHighlightedQuestionNumber(questionNumber);

    window.setTimeout(() => {
      const el = document.getElementById(`question-${questionNumber}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);

    window.setTimeout(() => {
      setHighlightedQuestionNumber((curr) => (curr === questionNumber ? null : curr));
    }, 2600);
  };

  const handleGenerate = async (request: GenerationRequest) => {
    setIsGenerating(true);
    setApiError(null);
    setCloudError(null);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        paper?: ExamPaper;
        error?: string;
      };

      if (!response.ok || !payload.paper) {
        throw new Error(
          payload.error || `Server returned status ${response.status}. Please try again.`
        );
      }

      let createdPaper = payload.paper;

      if (user) {
        createdPaper = await savePaperToCloud(user, createdPaper, []);
      } else {
        setPapers((prev) => [createdPaper, ...prev.filter((p) => p.id !== createdPaper.id)]);
      }

      setActivePaperId(createdPaper.id);
      setUnitFilter('all');
      setOpenAnswerIds(new Set());
      setActiveTab('paper');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error: unknown) {
      setApiError(
        extractFriendlyError(error, 'Failed to generate examination paper. Please try again.')
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectPaper = (paperId: string) => {
    setActivePaperId(paperId);
    setUnitFilter('all');
    setOpenAnswerIds(new Set());
    setActiveTab('paper');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleDeletePaper = async (paperId: string) => {
    setCloudError(null);
    if (user) {
      try {
        await deletePaperFromCloud(user.uid, paperId);
      } catch (error: unknown) {
        setCloudError(extractFriendlyError(error, 'Unable to delete paper from Cloud Firestore.'));
      }
      return;
    }

    setPapers((prev) => {
      const next = prev.filter((p) => p.id !== paperId);
      if (paperId === activePaperId) {
        setActivePaperId(next[0]?.id ?? '');
      }
      return next;
    });
    setCheckedByPaper((prev) => {
      const next = { ...prev };
      delete next[paperId];
      return next;
    });
  };

  const handleRestoreSample = async () => {
    setCloudError(null);
    if (user) {
      try {
        if (papers.some((p) => p.id === DEFAULT_SAMPLE_PAPER.id)) {
          setActivePaperId(DEFAULT_SAMPLE_PAPER.id);
          setActiveTab('paper');
          return;
        }
        const saved = await savePaperToCloud(user, DEFAULT_SAMPLE_PAPER, []);
        setActivePaperId(saved.id);
        setUnitFilter('all');
        setOpenAnswerIds(new Set());
        setActiveTab('paper');
      } catch (error: unknown) {
        setCloudError(extractFriendlyError(error, 'Unable to save sample paper to Cloud Firestore.'));
      }
      return;
    }

    setPapers((prev) => [
      DEFAULT_SAMPLE_PAPER,
      ...prev.filter((p) => p.id !== DEFAULT_SAMPLE_PAPER.id),
    ]);
    setActivePaperId(DEFAULT_SAMPLE_PAPER.id);
    setUnitFilter('all');
    setOpenAnswerIds(new Set());
    setActiveTab('paper');
  };

  const handleSwitchTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    if (tab !== 'sources') setApiError(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenPrintDialog = (defaultMode: PrintMode, targetPaperId?: string) => {
    if (targetPaperId && targetPaperId !== activePaperId) {
      setActivePaperId(targetPaperId);
    }
    const targetPaper =
      (targetPaperId ? papers.find((p) => p.id === targetPaperId) : activePaper) ?? activePaper;
    const safeMode =
      (defaultMode === 'notes-only' || defaultMode === 'full-pack') &&
      (!targetPaper || targetPaper.notes.length === 0)
        ? 'paper-with-answers'
        : defaultMode;
    setPrintMode(safeMode);
    setPrintDialogOpen(true);
  };

  const handleConfirmPrint = () => {
    setPrintDialogOpen(false);
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        window.print();
      }, 40);
    });
  };

  return (
    <>
      <div className="print:hidden min-h-screen bg-slate-50 text-slate-900 flex flex-col">
        <TopBar
          activeTab={activeTab}
          onSelectTab={handleSwitchTab}
          onNewPaper={() => handleSwitchTab('sources')}
        />

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7">
          {cloudError && (
            <div
              role="alert"
              className="mb-5 flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-700" aria-hidden="true" />
                <span>{cloudError}</span>
              </div>
              <button
                type="button"
                onClick={() => setCloudError(null)}
                className="text-xs font-semibold underline underline-offset-2 whitespace-nowrap shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {isLoadingCloud ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 flex flex-col items-center justify-center gap-3 text-slate-600">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-900" aria-hidden="true" />
              <p className="text-sm">Syncing examination papers from Cloud Firestore...</p>
            </div>
          ) : (
            <>
              {activeTab === 'sources' && (
                <SourceStudioView
                  isGenerating={isGenerating}
                  apiError={apiError}
                  onGenerate={handleGenerate}
                />
              )}

              {activeTab === 'paper' && (
                activePaper ? (
                  <ExamPaperView
                    paper={activePaper}
                    unitFilter={unitFilter}
                    openAnswerIds={openAnswerIds}
                    checkedCriterionIds={activeCheckedSet}
                    highlightedQuestionNumber={highlightedQuestionNumber}
                    onChangeUnitFilter={setUnitFilter}
                    onToggleAnswer={handleToggleAnswer}
                    onShowAllAnswers={handleShowAllAnswers}
                    onHideAllAnswers={handleHideAllAnswers}
                    onToggleCriterion={handleToggleCriterion}
                    onResetSelfCheck={handleResetSelfCheck}
                    onSwitchToNotes={() => handleSwitchTab('notes')}
                    onOpenPrint={() =>
                      handleOpenPrintDialog(
                        openAnswerIds.size > 0 ? 'paper-with-answers' : 'questions-only'
                      )
                    }
                  />
                ) : (
                  <SavedPapersView
                    papers={papers}
                    activePaperId=""
                    checkedByPaper={checkedByPaper}
                    user={user}
                    authReady={authReady}
                    isSigningIn={isSigningIn}
                    onSignIn={() => void handleSignIn()}
                    onSignOut={() => void handleSignOut()}
                    onSelectPaper={handleSelectPaper}
                    onPrintPaper={(id) => handleOpenPrintDialog('paper-with-answers', id)}
                    onDeletePaper={(id) => void handleDeletePaper(id)}
                    onRestoreSample={() => void handleRestoreSample()}
                    onNewPaper={() => handleSwitchTab('sources')}
                  />
                )
              )}

              {activeTab === 'notes' && (
                activePaper ? (
                  <StudyNotesView
                    paper={activePaper}
                    onJumpToQuestion={handleJumpToQuestion}
                    onOpenSources={() => handleSwitchTab('sources')}
                    onOpenPrint={() => handleOpenPrintDialog('notes-only')}
                  />
                ) : (
                  <SourceStudioView
                    isGenerating={isGenerating}
                    apiError={apiError}
                    onGenerate={handleGenerate}
                  />
                )
              )}

              {activeTab === 'saved' && (
                <SavedPapersView
                  papers={papers}
                  activePaperId={activePaper?.id ?? ''}
                  checkedByPaper={checkedByPaper}
                  user={user}
                  authReady={authReady}
                  isSigningIn={isSigningIn}
                  onSignIn={() => void handleSignIn()}
                  onSignOut={() => void handleSignOut()}
                  onSelectPaper={handleSelectPaper}
                  onPrintPaper={(id) => handleOpenPrintDialog('paper-with-answers', id)}
                  onDeletePaper={(id) => void handleDeletePaper(id)}
                  onRestoreSample={() => void handleRestoreSample()}
                  onNewPaper={() => handleSwitchTab('sources')}
                />
              )}
            </>
          )}
        </main>

        <footer className="no-print border-t border-slate-200 bg-white mt-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>SemScript · College End-Semester Exam &amp; Revision Notes Studio</span>
              {authReady && (
                <>
                  <span aria-hidden="true">·</span>
                  {user ? (
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      <Cloud className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      <span>Cloud synced ({user.displayName || user.email})</span>
                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        className="ml-1 inline-flex items-center gap-1 font-medium text-indigo-900 hover:underline underline-offset-2"
                      >
                        <LogOut className="w-3 h-3" aria-hidden="true" />
                        Sign out
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isSigningIn}
                      onClick={() => void handleSignIn()}
                      className="inline-flex items-center gap-1 font-medium text-indigo-900 hover:underline underline-offset-2"
                    >
                      <LogIn className="w-3 h-3" aria-hidden="true" />
                      {isSigningIn ? 'Signing in...' : 'Sign in with Google for Cloud Sync'}
                    </button>
                  )}
                </>
              )}
            </div>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => handleSwitchTab('sources')}
                className="hover:text-slate-900 transition-colors"
              >
                Upload Sources
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTab('notes')}
                className="hover:text-slate-900 transition-colors"
              >
                Study Notes
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTab('saved')}
                className="hover:text-slate-900 transition-colors"
              >
                Saved Papers
              </button>
            </div>
          </div>
        </footer>
      </div>

      {activePaper && (
        <>
          <PrintDialog
            isOpen={printDialogOpen}
            paper={activePaper}
            selectedMode={printMode}
            onSelectMode={setPrintMode}
            onConfirmPrint={handleConfirmPrint}
            onClose={() => setPrintDialogOpen(false)}
          />
          <PrintSheet paper={activePaper} mode={printMode} />
        </>
      )}
    </>
  );
}
