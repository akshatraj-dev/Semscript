import { ArrowRight, BookOpen, Printer } from 'lucide-react';
import type { ExamPaper } from '../types/exam';

interface StudyNotesViewProps {
  paper: ExamPaper;
  onJumpToQuestion: (questionNumber: number) => void;
  onOpenSources: () => void;
  onOpenPrint: () => void;
}

export function StudyNotesView({
  paper,
  onJumpToQuestion,
  onOpenSources,
  onOpenPrint,
}: StudyNotesViewProps) {
  if (!paper.notes || paper.notes.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <BookOpen className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            No revision notes generated for this paper
          </h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            This examination was created in question-only mode. Open the source composer to regenerate with structured unit revision notes enabled.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSources}
          className="px-4 py-2 text-sm font-medium text-white bg-indigo-900 hover:bg-indigo-800 rounded-lg transition-colors"
        >
          Open Source Composer
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl">
      {/* Notes Sheet Masthead */}
      <div className="px-6 py-7 sm:px-10 sm:py-8 border-b border-slate-200 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            <span className="font-mono font-semibold text-indigo-900">{paper.courseCode}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Exam-Focused Revision Notes</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{paper.notes.length} Units Synthesized</span>
          </p>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            {paper.courseTitle} — Study Notes
          </h1>
          <p className="mt-2.5 text-sm text-slate-600 leading-relaxed max-w-[74ch]">
            Concise definitions, core formulas, and high-yield examiner checkpoints distilled from your source syllabus and lecture notes. Use the linked question buttons to jump straight into timed long-answer practice.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPrint}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-indigo-900 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
        >
          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
          Print Notes
        </button>
      </div>

      {/* Unit-by-Unit Notes */}
      <div className="px-6 sm:px-10 divide-y divide-slate-200">
        {paper.notes.map((unit, index) => (
          <section key={unit.id} className="py-8 sm:py-9 space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-slate-500 mb-1">
                  0{index + 1}. Revision Unit
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900">
                  {unit.unitTitle}
                </h2>
              </div>

              {unit.relatedQuestionNumbers.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-500">Tested in:</span>
                  {unit.relatedQuestionNumbers.map((qNum) => (
                    <button
                      key={qNum}
                      type="button"
                      onClick={() => onJumpToQuestion(qNum)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono font-medium text-indigo-900 bg-indigo-50 hover:bg-indigo-100 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
                    >
                      <span>View Q{qNum}</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <p className="text-[15px] leading-7 text-slate-700 max-w-[74ch]">
              {unit.summary}
            </p>

            {/* Key Concepts Grid */}
            {unit.keyConcepts.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Key Concepts &amp; Definitions
                </h3>
                <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5 pt-1">
                  {unit.keyConcepts.map((concept, cIdx) => (
                    <div
                      key={cIdx}
                      className="pt-3 border-t border-slate-100 space-y-1"
                    >
                      <dt className="text-sm font-semibold text-slate-900">
                        {concept.term}
                      </dt>
                      <dd className="text-sm leading-relaxed text-slate-600">
                        {concept.explanation}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {/* Formulas & Frameworks */}
            {unit.formulasOrFrameworks.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Core Formulas &amp; Analytical Frameworks
                </h3>
                <div className="bg-slate-900 text-slate-100 rounded-lg p-4 space-y-2 overflow-x-auto">
                  {unit.formulasOrFrameworks.map((formula, fIdx) => (
                    <div key={fIdx} className="font-mono text-xs sm:text-[13px] leading-6">
                      {formula}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* High-Yield Exam Takeaways */}
            {unit.highYieldTakeaways.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  High-Yield End-Semester Takeaways
                </h3>
                <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed text-slate-700 max-w-[74ch]">
                  {unit.highYieldTakeaways.map((item, tIdx) => (
                    <li key={tIdx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
