import { Cloud, FileText, LogIn, LogOut, Printer, RotateCcw, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { ExamPaper } from '../types/exam';
import { calculateSelfCheckScore, formatDuration } from '../utils/examLogic';

interface SavedPapersViewProps {
  papers: ExamPaper[];
  activePaperId: string;
  checkedByPaper: Record<string, string[]>;
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onSelectPaper: (paperId: string) => void;
  onPrintPaper: (paperId: string) => void;
  onDeletePaper: (paperId: string) => void;
  onRestoreSample: () => void;
  onNewPaper: () => void;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function SavedPapersView({
  papers,
  activePaperId,
  checkedByPaper,
  user,
  authReady,
  isSigningIn,
  onSignIn,
  onSignOut,
  onSelectPaper,
  onPrintPaper,
  onDeletePaper,
  onRestoreSample,
  onNewPaper,
}: SavedPapersViewProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl">
      <div className="px-6 py-7 sm:px-10 sm:py-8 border-b border-slate-200 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {user ? (
              <>
                <span className="text-emerald-700 font-semibold">Cloud Firestore Synced</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{user.displayName || user.email || 'Signed-in Account'}</span>
              </>
            ) : (
              <span>Cloud Firestore · Sign in with Google to save and sync papers across devices</span>
            )}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Saved Examination Papers
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {authReady && (
            user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-900 hover:bg-indigo-800 disabled:opacity-65 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
              </button>
            )
          )}

          <button
            type="button"
            onClick={onNewPaper}
            className="px-4 py-2 text-xs font-medium text-indigo-900 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
          >
            Generate New Paper
          </button>
        </div>
      </div>

      {/* Prompt banner when browsing in guest preview mode */}
      {authReady && !user && (
        <div className="px-6 py-4 sm:px-10 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-slate-700">
            <Cloud className="w-4 h-4 text-indigo-900 shrink-0" aria-hidden="true" />
            <span>
              You are viewing a preview session. Sign in with Google to save generated papers and rubric progress to your private Cloud Firestore database.
            </span>
          </div>
        </div>
      )}

      {papers.length === 0 ? (
        <div className="p-10 text-center space-y-4">
          <FileText className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              {user ? 'No saved papers in your cloud archive yet' : 'No papers in this preview session'}
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Generate an end-semester exam paper from your syllabus or add the sample Operating Systems paper to explore the marking rubric workflow.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onNewPaper}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-900 hover:bg-indigo-800 rounded-lg transition-colors"
            >
              Create Exam Paper
            </button>
            <button
              type="button"
              onClick={onRestoreSample}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              {user ? 'Save Sample Paper to Cloud' : 'Restore Sample Paper'}
            </button>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200">
          {papers.map((paper) => {
            const isActive = paper.id === activePaperId;
            const checkedSet = new Set(checkedByPaper[paper.id] ?? []);
            const score = calculateSelfCheckScore(paper.questions, checkedSet);

            return (
              <li
                key={paper.id}
                className={`px-6 py-5 sm:px-10 flex flex-wrap items-center justify-between gap-4 transition-colors ${
                  isActive ? 'bg-indigo-50/40' : 'hover:bg-slate-50/70'
                }`}
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-indigo-900">
                      {paper.courseCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDate(paper.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {paper.questions.length} Qs / {paper.totalMarks} Marks / {formatDuration(paper.durationMinutes)}
                    </span>
                    {paper.notes.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{paper.notes.length} Study Units</span>
                      </>
                    )}
                    {isActive && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-indigo-900">Active Paper</span>
                      </>
                    )}
                  </div>

                  <h2 className="font-display text-lg font-semibold text-slate-900 truncate">
                    {paper.courseTitle}
                  </h2>

                  {score.earnedMarks > 0 && (
                    <p className="text-xs font-mono text-emerald-700 tabular-nums">
                      Self-check progress: {score.earnedMarks} / {score.totalMarks} marks ({score.percentage}%)
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPrintPaper(paper.id)}
                    aria-label={`Print exam paper ${paper.courseTitle}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    Print
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectPaper(paper.id)}
                    aria-label={`Open exam paper ${paper.courseTitle}`}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 ${
                      isActive
                        ? 'bg-indigo-900 text-white hover:bg-indigo-800'
                        : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {isActive ? 'View Paper' : 'Open Paper'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeletePaper(paper.id)}
                    aria-label={`Delete paper ${paper.courseTitle}`}
                    className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
