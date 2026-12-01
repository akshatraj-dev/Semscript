import { ChevronDown, ChevronUp, CheckSquare, Square, BookOpenCheck } from 'lucide-react';
import type { ExamQuestion } from '../types/exam';

interface QuestionCardProps {
  question: ExamQuestion;
  isAnswerOpen: boolean;
  isHighlighted: boolean;
  checkedCriterionIds: ReadonlySet<string>;
  onToggleAnswer: (questionId: string) => void;
  onToggleCriterion: (criterionId: string) => void;
}

export function QuestionCard({
  question,
  isAnswerOpen,
  isHighlighted,
  checkedCriterionIds,
  onToggleAnswer,
  onToggleCriterion,
}: QuestionCardProps) {
  const earnedForQuestion = question.markingScheme.reduce(
    (sum, item) => (checkedCriterionIds.has(item.id) ? sum + item.marks : sum),
    0
  );

  const answerPanelId = `answer-panel-${question.id}`;

  return (
    <article
      id={`question-${question.number}`}
      data-testid={`question-card-${question.number}`}
      className={`scroll-mt-28 py-6 sm:py-7 border-b border-slate-200 last:border-b-0 transition-colors duration-200 ${
        isHighlighted ? 'bg-indigo-50/40 -mx-4 px-4 sm:-mx-8 sm:px-8 rounded-lg' : ''
      }`}
    >
      {/* Clean unboxed typographic metadata line */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 mb-3">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
          <span className="font-mono font-semibold text-indigo-900 text-sm">
            Q{question.number}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-slate-700">{question.unit}</span>
          <span aria-hidden="true">·</span>
          <span>{question.bloomLevel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">~{question.estimatedMinutes} min</span>
        </div>

        <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums whitespace-nowrap shrink-0">
          [{question.totalMarks} Marks]
        </div>
      </div>

      {/* Main Long Answer Question Stem */}
      <h3 className="text-base sm:text-[17px] font-semibold leading-relaxed text-slate-900 max-w-[76ch]">
        {question.questionText}
      </h3>

      {/* Optional structured sub-parts */}
      {question.subParts && question.subParts.length > 0 && (
        <ul className="mt-3.5 space-y-2 text-[15px] leading-relaxed text-slate-700 max-w-[74ch]">
          {question.subParts.map((part, idx) => (
            <li key={idx} className="pl-1">
              {part}
            </li>
          ))}
        </ul>
      )}

      {/* Action Bar: Show Answer Button & Self-Check Summary */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 no-print">
        <button
          type="button"
          onClick={() => onToggleAnswer(question.id)}
          aria-expanded={isAnswerOpen}
          aria-controls={answerPanelId}
          aria-label={isAnswerOpen ? `Hide Answer for Q${question.number}` : `Show Answer for Q${question.number}`}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-700 ${
            isAnswerOpen
              ? 'bg-indigo-900 text-white border-indigo-900 hover:bg-indigo-800'
              : 'bg-white text-indigo-900 border-indigo-200 hover:bg-indigo-50 hover:border-indigo-300'
          }`}
        >
          <span>{isAnswerOpen ? 'Hide Answer' : 'Show Answer'}</span>
          {isAnswerOpen ? (
            <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
        </button>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span>
            Includes {question.markingScheme.length}-point marking scheme &amp; full solution
          </span>
          {earnedForQuestion > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono font-medium text-emerald-700 tabular-nums">
                <BookOpenCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Self-checked: {earnedForQuestion}/{question.totalMarks} marks
              </span>
            </>
          )}
        </div>
      </div>

      {/* Expandable Answer + Marking Scheme Panel */}
      {isAnswerOpen && (
        <section
          id={answerPanelId}
          aria-label={`Marking Scheme and Model Answer for Q${question.number}`}
          className="mt-6 pt-6 border-t border-slate-200 space-y-8"
        >
          {/* 1. University Marking Scheme Table */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h4 className="text-sm font-semibold text-slate-900">
                Marking Scheme &amp; Self-Check Rubric
              </h4>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                Check criteria covered in your practice answer ({earnedForQuestion} / {question.totalMarks} marks)
              </span>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg bg-slate-50/70">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100/70 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 pl-4 pr-2 w-10">Check</th>
                    <th className="py-2.5 px-3">Evaluation Criterion</th>
                    <th className="py-2.5 px-3">Examiner Expectation</th>
                    <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80">
                  {question.markingScheme.map((criterion) => {
                    const isChecked = checkedCriterionIds.has(criterion.id);
                    return (
                      <tr
                        key={criterion.id}
                        className={isChecked ? 'bg-emerald-50/50' : 'bg-white'}
                      >
                        <td className="py-3 pl-4 pr-2 align-top">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={isChecked}
                            aria-label={`Mark criterion "${criterion.step}" (${criterion.marks} marks) as completed for Q${question.number}`}
                            onClick={() => onToggleCriterion(criterion.id)}
                            className="mt-0.5 text-slate-500 hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 rounded"
                          >
                            {isChecked ? (
                              <CheckSquare className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                            ) : (
                              <Square className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-3 align-top font-medium text-slate-900 min-w-[180px]">
                          {criterion.step}
                        </td>
                        <td className="py-3 px-3 align-top text-slate-600 leading-relaxed">
                          {criterion.expectation}
                        </td>
                        <td className="py-3 pl-3 pr-4 align-top text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {criterion.marks}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                    <td colSpan={3} className="py-2.5 pl-4 pr-3 text-right">
                      Total Allocation
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono text-sm text-indigo-900 tabular-nums">
                      {question.totalMarks}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* 2. Complete Structured Model Answer */}
          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-4">
              Model Long Answer
            </h4>
            <div className="space-y-6">
              {question.answerSections.map((section, idx) => (
                <div key={idx} className="space-y-2.5">
                  <h5 className="text-[15px] font-semibold text-indigo-950">
                    {section.heading}
                  </h5>
                  <p className="text-[15px] leading-7 text-slate-700 max-w-[74ch]">
                    {section.content}
                  </p>
                  {section.keyPoints && section.keyPoints.length > 0 && (
                    <ul className="mt-2 space-y-1.5 pl-5 list-disc text-[14.5px] leading-relaxed text-slate-700 max-w-[74ch]">
                      {section.keyPoints.map((point, pIdx) => (
                        <li key={pIdx}>{point}</li>
                      ))}
                    </ul>
                  )}
                  {section.formulaOrDiagram && (
                    <pre className="mt-3 p-4 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs sm:text-[13px] leading-6 overflow-x-auto whitespace-pre">
                      {section.formulaOrDiagram}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 3. Examiner Tips */}
          {question.examinerTips && question.examinerTips.length > 0 && (
            <div className="pt-5 border-t border-slate-200">
              <h4 className="text-sm font-semibold text-slate-900 mb-2">
                Examiner Grading Notes
              </h4>
              <ul className="space-y-1.5 pl-5 list-disc text-sm leading-relaxed text-slate-600 max-w-[74ch]">
                {question.examinerTips.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </article>
  );
}
