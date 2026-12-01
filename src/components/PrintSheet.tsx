import type { ExamPaper, PrintMode } from '../types/exam';
import { formatDuration } from '../utils/examLogic';

interface PrintSheetProps {
  paper: ExamPaper;
  mode: PrintMode;
}

export function PrintSheet({ paper, mode }: PrintSheetProps) {
  const showNotes = (mode === 'notes-only' || mode === 'full-pack') && paper.notes.length > 0;
  const showQuestions = mode !== 'notes-only';
  const showAnswers = mode === 'paper-with-answers' || mode === 'full-pack';

  const modeSubtitle: Record<PrintMode, string> = {
    'questions-only': 'Question Paper',
    'paper-with-answers': 'Examination Paper, Marking Scheme & Model Solutions',
    'notes-only': 'Revision Study Notes',
    'full-pack': 'Complete Study Pack (Revision Notes, Exam Paper & Solutions)',
  };

  return (
    <div
      data-testid="print-sheet"
      data-print-mode={mode}
      className="hidden print:block text-slate-900 bg-white"
    >
      {/* Formal Printable Masthead */}
      <header className="pb-5 border-b-2 border-slate-900">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold text-slate-600">
              {paper.courseCode} · {paper.semesterLabel}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-slate-950">
              {paper.courseTitle}
            </h1>
            <p className="mt-1 text-xs font-medium text-slate-600">
              {modeSubtitle[mode]}
            </p>
          </div>

          <div className="text-right font-mono text-xs text-slate-800 space-y-0.5 tabular-nums shrink-0">
            {showQuestions && (
              <>
                <div>Max Marks: {paper.totalMarks}</div>
                <div>Duration: {formatDuration(paper.durationMinutes)}</div>
                <div>Questions: {paper.questions.length}</div>
              </>
            )}
            {mode === 'notes-only' && <div>Units: {paper.notes.length}</div>}
          </div>
        </div>
      </header>

      {/* Section 1: Revision Notes (when notes-only or full-pack) */}
      {showNotes && (
        <section className="mt-6 space-y-6">
          {mode === 'full-pack' && (
            <h2 className="font-display text-lg font-semibold text-slate-950 border-b border-slate-300 pb-1.5">
              Part I — Revision Study Notes
            </h2>
          )}

          {paper.notes.map((unit, idx) => (
            <div key={unit.id} className="space-y-3 pb-5 border-b border-slate-200 last:border-b-0">
              <div className="print-avoid-break">
                <p className="font-mono text-[11px] text-slate-500">
                  0{idx + 1}. Revision Unit
                </p>
                <h3 className="font-display text-base font-semibold text-slate-950">
                  {unit.unitTitle}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  {unit.summary}
                </p>
              </div>

              {unit.keyConcepts.length > 0 && (
                <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                  {unit.keyConcepts.map((kc, cIdx) => (
                    <div key={cIdx} className="print-avoid-break">
                      <div className="text-xs font-semibold text-slate-900">{kc.term}</div>
                      <div className="text-[11px] leading-relaxed text-slate-700">
                        {kc.explanation}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {unit.formulasOrFrameworks.length > 0 && (
                <div className="print-avoid-break print-code-block rounded p-3 font-mono text-[11px] leading-5 space-y-1">
                  {unit.formulasOrFrameworks.map((f, fIdx) => (
                    <div key={fIdx}>{f}</div>
                  ))}
                </div>
              )}

              {unit.highYieldTakeaways.length > 0 && (
                <div className="print-avoid-break">
                  <div className="text-[11px] font-semibold text-slate-900 mb-1">
                    High-Yield Takeaways
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] leading-relaxed text-slate-700">
                    {unit.highYieldTakeaways.map((tip, tIdx) => (
                      <li key={tIdx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Section 2: Examination Paper (+ optional Marking Schemes & Model Answers) */}
      {showQuestions && (
        <section className={showNotes ? 'print-break-before pt-2' : 'mt-5'}>
          {mode === 'full-pack' && (
            <h2 className="font-display text-lg font-semibold text-slate-950 border-b border-slate-300 pb-1.5 mb-4">
              Part II — End-Semester Examination Paper &amp; Solutions
            </h2>
          )}

          {paper.generalInstructions.length > 0 && (
            <div className="print-avoid-break mb-5 pb-4 border-b border-slate-200">
              <h3 className="text-xs font-semibold text-slate-900 mb-1">
                General Instructions
              </h3>
              <ol className="list-decimal pl-4 space-y-0.5 text-[11px] text-slate-700 leading-relaxed">
                {paper.generalInstructions.map((inst, i) => (
                  <li key={i}>{inst}</li>
                ))}
              </ol>
            </div>
          )}

          <div className="space-y-6">
            {paper.questions.map((q) => (
              <article
                key={q.id}
                className="pb-5 border-b border-slate-200 last:border-b-0 space-y-3"
              >
                <div className="print-avoid-break space-y-1.5">
                  <div className="flex items-baseline justify-between gap-4 text-[11px] text-slate-600">
                    <div>
                      <span className="font-mono font-semibold text-slate-950 text-xs">
                        Q{q.number}.
                      </span>{' '}
                      <span>{q.unit}</span> · <span>{q.bloomLevel}</span>
                    </div>
                    <span className="font-mono font-semibold text-slate-950 tabular-nums shrink-0">
                      [{q.totalMarks} Marks]
                    </span>
                  </div>

                  <p className="text-xs font-semibold leading-relaxed text-slate-950">
                    {q.questionText}
                  </p>

                  {q.subParts && q.subParts.length > 0 && (
                    <ul className="space-y-1 pl-2 text-xs leading-relaxed text-slate-800">
                      {q.subParts.map((part, pIdx) => (
                        <li key={pIdx}>{part}</li>
                      ))}
                    </ul>
                  )}
                </div>

                {showAnswers && (
                  <div className="pt-3 border-t border-slate-200 space-y-4">
                    {/* Marking Scheme Table */}
                    <div className="print-avoid-break">
                      <h4 className="text-[11px] font-semibold text-slate-900 mb-1.5">
                        Marking Scheme ({q.totalMarks} Marks)
                      </h4>
                      <table className="w-full text-left border-collapse text-[11px] border border-slate-300">
                        <thead>
                          <tr className="bg-slate-100 border-b border-slate-300">
                            <th className="py-1.5 px-2.5 font-semibold text-slate-800">Criterion</th>
                            <th className="py-1.5 px-2.5 font-semibold text-slate-800">Examiner Expectation</th>
                            <th className="py-1.5 px-2.5 font-semibold text-slate-800 text-right">Marks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {q.markingScheme.map((ms) => (
                            <tr key={ms.id}>
                              <td className="py-1.5 px-2.5 font-medium text-slate-900 align-top">
                                {ms.step}
                              </td>
                              <td className="py-1.5 px-2.5 text-slate-700 align-top">
                                {ms.expectation}
                              </td>
                              <td className="py-1.5 px-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums align-top">
                                {ms.marks}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Full Model Answer */}
                    <div className="space-y-3">
                      <h4 className="text-[11px] font-semibold text-slate-900">
                        Model Long Answer
                      </h4>
                      {q.answerSections.map((sec, sIdx) => (
                        <div key={sIdx} className="space-y-1">
                          <div className="text-xs font-semibold text-slate-950">
                            {sec.heading}
                          </div>
                          <p className="text-[11.5px] leading-relaxed text-slate-800">
                            {sec.content}
                          </p>
                          {sec.keyPoints && sec.keyPoints.length > 0 && (
                            <ul className="list-disc pl-4 space-y-0.5 text-[11px] leading-relaxed text-slate-800">
                              {sec.keyPoints.map((kp, kIdx) => (
                                <li key={kIdx}>{kp}</li>
                              ))}
                            </ul>
                          )}
                          {sec.formulaOrDiagram && (
                            <pre className="print-avoid-break print-code-block mt-1.5 p-2.5 rounded font-mono text-[10.5px] leading-5 whitespace-pre-wrap break-words">
                              {sec.formulaOrDiagram}
                            </pre>
                          )}
                        </div>
                      ))}
                    </div>

                    {q.examinerTips && q.examinerTips.length > 0 && (
                      <div className="print-avoid-break pt-2 border-t border-slate-200">
                        <div className="text-[11px] font-semibold text-slate-900 mb-0.5">
                          Examiner Notes
                        </div>
                        <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">
                          {q.examinerTips.map((tip, tIdx) => (
                            <li key={tIdx}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
