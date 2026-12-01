import { Download, Eye, EyeOff, Printer, RotateCcw } from 'lucide-react';
import type { ExamPaper } from '../types/exam';
import {
  calculateSelfCheckScore,
  filterQuestionsByUnit,
  formatDuration,
  formatPaperToMarkdown,
  getUniqueUnits,
} from '../utils/examLogic';
import { QuestionCard } from './QuestionCard';

interface ExamPaperViewProps {
  paper: ExamPaper;
  unitFilter: string;
  openAnswerIds: ReadonlySet<string>;
  checkedCriterionIds: ReadonlySet<string>;
  highlightedQuestionNumber: number | null;
  onChangeUnitFilter: (unit: string) => void;
  onToggleAnswer: (questionId: string) => void;
  onShowAllAnswers: () => void;
  onHideAllAnswers: () => void;
  onToggleCriterion: (criterionId: string) => void;
  onResetSelfCheck: () => void;
  onSwitchToNotes: () => void;
  onOpenPrint: () => void;
}

export function ExamPaperView({
  paper,
  unitFilter,
  openAnswerIds,
  checkedCriterionIds,
  highlightedQuestionNumber,
  onChangeUnitFilter,
  onToggleAnswer,
  onShowAllAnswers,
  onHideAllAnswers,
  onToggleCriterion,
  onResetSelfCheck,
  onSwitchToNotes,
  onOpenPrint,
}: ExamPaperViewProps) {
  const units = getUniqueUnits(paper.questions);
  const filteredQuestions = filterQuestionsByUnit(paper.questions, unitFilter);
  const score = calculateSelfCheckScore(paper.questions, checkedCriterionIds);
  const allFilteredOpen =
    filteredQuestions.length > 0 &&
    filteredQuestions.every((q) => openAnswerIds.has(q.id));

  const handleExportMarkdown = (includeAnswers: boolean) => {
    const markdown = formatPaperToMarkdown(paper, includeAnswers);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const slug = paper.courseCode.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    anchor.href = url;
    anchor.download = `${slug}-${includeAnswers ? 'exam-with-answers' : 'question-paper'}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Main University Examination Broadsheet */}
      <div className="bg-white border border-slate-200 rounded-xl print-sheet">
        {/* Formal Examination Paper Header */}
        <div className="px-6 py-5 sm:px-9 sm:py-6 border-b border-slate-200">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-medium text-slate-500">
                <span className="font-mono font-semibold text-indigo-900">{paper.courseCode}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>{paper.semesterLabel}</span>
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
                {paper.courseTitle}
              </h1>
            </div>

            {paper.notes.length > 0 && (
              <button
                type="button"
                onClick={onSwitchToNotes}
                className="no-print text-sm font-medium text-indigo-900 hover:text-indigo-700 underline underline-offset-4 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 rounded-sm"
              >
                Read Revision Notes ({paper.notes.length} Units)
              </button>
            )}
          </div>

          {/* Exam Metrics Strip */}
          <dl className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
            <div>
              <dt className="text-xs text-slate-500 whitespace-nowrap">Maximum Marks</dt>
              <dd className="mt-0.5 font-mono text-base sm:text-lg font-semibold text-slate-900 tabular-nums">
                {paper.totalMarks} Marks
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 whitespace-nowrap">Recommended Time</dt>
              <dd className="mt-0.5 font-mono text-base sm:text-lg font-semibold text-slate-900 tabular-nums">
                {formatDuration(paper.durationMinutes)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 whitespace-nowrap">Long Questions</dt>
              <dd className="mt-0.5 font-mono text-base sm:text-lg font-semibold text-slate-900 tabular-nums">
                {paper.questions.length} Questions
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 flex items-center gap-2 whitespace-nowrap">
                <span>Self-Check</span>
                {score.earnedMarks > 0 && (
                  <button
                    type="button"
                    onClick={onResetSelfCheck}
                    aria-label="Reset self-check marks"
                    className="no-print inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    Reset
                  </button>
                )}
              </dt>
              <dd
                data-testid="self-check-score"
                className={`mt-0.5 font-mono text-base sm:text-lg font-semibold tabular-nums whitespace-nowrap ${
                  score.earnedMarks > 0 ? 'text-emerald-700' : 'text-slate-900'
                }`}
              >
                {score.earnedMarks} / {score.totalMarks}{' '}
                <span className="text-xs font-normal text-slate-500">
                  ({score.percentage}%)
                </span>
              </dd>
            </div>
          </dl>

          {/* General Examination Instructions */}
          {paper.generalInstructions.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <h2 className="font-sans text-xs font-semibold text-slate-700 mb-1.5">
                General Instructions
              </h2>
              <ol className="list-decimal pl-5 space-y-0.5 text-[13.5px] text-slate-600 leading-relaxed max-w-[78ch]">
                {paper.generalInstructions.map((instruction, idx) => (
                  <li key={idx}>{instruction}</li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {/* Interactive Exam Toolbar: Unit Filters & Bulk Answer Controls */}
        <div className="no-print px-6 py-3.5 sm:px-9 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          {/* Interactive Filter Tabs */}
          <div
            role="group"
            aria-label="Filter questions by unit"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => onChangeUnitFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 ${
                unitFilter === 'all'
                  ? 'bg-indigo-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              All Units ({paper.questions.length})
            </button>
            {units.map((unit) => {
              const shortLabel = unit.includes(':') ? unit.split(':')[0].trim() : unit;
              const isSelected = unitFilter === unit;
              return (
                <button
                  key={unit}
                  type="button"
                  onClick={() => onChangeUnitFilter(unit)}
                  title={unit}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 ${
                    isSelected
                      ? 'bg-indigo-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>

          {/* Bulk Show/Hide & Export Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={allFilteredOpen ? onHideAllAnswers : onShowAllAnswers}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
            >
              {allFilteredOpen ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  Hide All Answers
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  Show All Answers
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleExportMarkdown(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export Markdown
            </button>

            <button
              type="button"
              onClick={onOpenPrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-900 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print / PDF
            </button>
          </div>
        </div>

        {/* Questions List */}
        <div className="px-6 sm:px-10 divide-y divide-slate-200">
          {filteredQuestions.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-slate-600">
                No questions match the selected unit filter.
              </p>
              <button
                type="button"
                onClick={() => onChangeUnitFilter('all')}
                className="mt-3 text-sm font-medium text-indigo-900 underline underline-offset-4"
              >
                Show all questions
              </button>
            </div>
          ) : (
            filteredQuestions.map((question) => (
              <QuestionCard
                key={question.id}
                question={question}
                isAnswerOpen={openAnswerIds.has(question.id)}
                isHighlighted={highlightedQuestionNumber === question.number}
                checkedCriterionIds={checkedCriterionIds}
                onToggleAnswer={onToggleAnswer}
                onToggleCriterion={onToggleCriterion}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
