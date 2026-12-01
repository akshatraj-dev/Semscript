import { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import type { ExamPaper, PrintMode } from '../types/exam';

interface PrintDialogProps {
  isOpen: boolean;
  paper: ExamPaper;
  selectedMode: PrintMode;
  onSelectMode: (mode: PrintMode) => void;
  onConfirmPrint: () => void;
  onClose: () => void;
}

interface PrintOption {
  id: PrintMode;
  title: string;
  description: string;
  requiresNotes?: boolean;
}

const PRINT_OPTIONS: PrintOption[] = [
  {
    id: 'questions-only',
    title: 'Question Paper Only',
    description:
      'Clean student examination sheet with instructions and long-answer questions. All marking schemes and model answers stay hidden.',
  },
  {
    id: 'paper-with-answers',
    title: 'Paper + Marking Scheme & Model Answers',
    description:
      'Complete examiner key with every question, full mark-by-mark marking scheme table, model solution, and examiner grading notes.',
  },
  {
    id: 'notes-only',
    title: 'Revision Study Notes Only',
    description:
      'Structured unit-by-unit concepts, definitions, formulas, and high-yield exam takeaways formatted for ink-friendly handouts.',
    requiresNotes: true,
  },
  {
    id: 'full-pack',
    title: 'Complete Study Pack (Notes + Paper + Answers)',
    description:
      'Prints revision notes followed by a clean page break and the full examination paper with marking schemes and model answers.',
    requiresNotes: true,
  },
];

export function PrintDialog({
  isOpen,
  paper,
  selectedMode,
  onSelectMode,
  onConfirmPrint,
  onClose,
}: PrintDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasNotes = paper.notes.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-dialog-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold text-indigo-900">
              {paper.courseCode} · {paper.courseTitle}
            </p>
            <h2
              id="print-dialog-title"
              className="mt-1 font-display text-xl font-semibold text-slate-900"
            >
              Print or Save as PDF
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close print options"
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <fieldset className="p-6 space-y-3">
          <legend className="sr-only">Choose what to include when printing</legend>
          {PRINT_OPTIONS.map((option) => {
            const disabled = Boolean(option.requiresNotes && !hasNotes);
            const checked = selectedMode === option.id;
            return (
              <label
                key={option.id}
                className={`flex items-start gap-3 p-3.5 rounded-lg border transition-colors ${
                  disabled
                    ? 'border-slate-100 bg-slate-50 opacity-55 cursor-not-allowed'
                    : checked
                    ? 'border-indigo-700 bg-indigo-50/40 cursor-pointer'
                    : 'border-slate-200 hover:border-slate-300 bg-white cursor-pointer'
                }`}
              >
                <input
                  type="radio"
                  name="printMode"
                  value={option.id}
                  checked={checked}
                  disabled={disabled}
                  onChange={() => onSelectMode(option.id)}
                  className="mt-1 h-4 w-4 text-indigo-900 border-slate-300 focus:ring-indigo-700"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-semibold text-slate-900">
                    {option.title}
                  </span>
                  <span className="block text-xs leading-relaxed text-slate-600">
                    {disabled
                      ? 'No study notes were generated for this paper.'
                      : option.description}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            Formatted with print margins &amp; ink-saving code boxes
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirmPrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-900 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-700"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
