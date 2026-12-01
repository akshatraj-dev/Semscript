import type { ExamPaper, ExamQuestion, StudyNoteUnit } from '../types/exam';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 80,
  UID_MAX: 128,
  DISPLAY_NAME_MAX: 120,
  COURSE_CODE_MAX: 40,
  COURSE_TITLE_MAX: 180,
  SEMESTER_LABEL_MAX: 140,
  SOURCE_EXCERPT_MAX: 1000,
  STRING_LIST_ITEM_MAX: 500,
  INSTRUCTIONS_MAX: 10,
  NOTES_MAX: 12,
  QUESTIONS_MIN: 1,
  QUESTIONS_MAX: 15,
  CHECKED_IDS_MAX: 200,
  DURATION_MIN: 30,
  DURATION_MAX: 360,
  MARKS_MIN: 5,
  MARKS_MAX: 500,
} as const;

export function sanitizeId(raw: string, maxLen: number = BLUEPRINT_LIMITS.ID_MAX): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : `paper-${Date.now()}`;
}

export function clampString(raw: string | undefined, maxLen: number, fallback: string): string {
  const trimmed = (raw ?? '').trim();
  if (trimmed.length === 0) return fallback.slice(0, maxLen);
  return trimmed.slice(0, maxLen);
}

export function sanitizeCheckedCriterionIds(ids: string[]): string[] {
  const deduped = new Set<string>();
  for (const id of ids) {
    const trimmed = (id ?? '').trim().slice(0, BLUEPRINT_LIMITS.STRING_LIST_ITEM_MAX);
    if (trimmed.length > 0) {
      deduped.add(trimmed);
    }
    if (deduped.size >= BLUEPRINT_LIMITS.CHECKED_IDS_MAX) break;
  }
  return Array.from(deduped);
}

function sanitizeQuestion(q: ExamQuestion, idx: number): ExamQuestion {
  return {
    id: sanitizeId(q.id || `q-${idx + 1}`),
    number: idx + 1,
    unit: clampString(q.unit, 160, `Unit ${idx + 1}`),
    bloomLevel: clampString(q.bloomLevel, 80, 'Analysis'),
    totalMarks: Math.min(100, Math.max(1, Math.round(Number(q.totalMarks) || 15))),
    estimatedMinutes: Math.min(180, Math.max(5, Math.round(Number(q.estimatedMinutes) || 30))),
    questionText: clampString(q.questionText, 2000, 'Long answer question.'),
    subParts: (q.subParts ?? [])
      .map((s) => s.trim().slice(0, 800))
      .filter(Boolean)
      .slice(0, 8),
    markingScheme: (q.markingScheme ?? []).slice(0, 12).map((ms, mIdx) => ({
      id: sanitizeId(ms.id || `ms-${idx + 1}-${mIdx + 1}`),
      step: clampString(ms.step, 200, `Criterion ${mIdx + 1}`),
      marks: Math.max(0.5, Number(ms.marks) || 1),
      expectation: clampString(ms.expectation, 800, 'Accurate explanation.'),
    })),
    answerSections: (q.answerSections ?? []).slice(0, 10).map((sec) => {
      const cleanSection: ExamQuestion['answerSections'][number] = {
        heading: clampString(sec.heading, 200, 'Model Solution'),
        content: clampString(sec.content, 6000, ''),
        keyPoints: (sec.keyPoints ?? [])
          .map((kp) => kp.trim().slice(0, 800))
          .filter(Boolean)
          .slice(0, 12),
      };
      if (sec.formulaOrDiagram && sec.formulaOrDiagram.trim().length > 0) {
        cleanSection.formulaOrDiagram = sec.formulaOrDiagram.trim().slice(0, 4000);
      }
      return cleanSection;
    }),
    examinerTips: (q.examinerTips ?? [])
      .map((t) => t.trim().slice(0, 600))
      .filter(Boolean)
      .slice(0, 6),
  };
}

function sanitizeNote(note: StudyNoteUnit, idx: number): StudyNoteUnit {
  return {
    id: sanitizeId(note.id || `note-${idx + 1}`),
    unitTitle: clampString(note.unitTitle, 180, `Unit ${idx + 1}`),
    summary: clampString(note.summary, 1500, ''),
    keyConcepts: (note.keyConcepts ?? []).slice(0, 15).map((kc) => ({
      term: clampString(kc.term, 140, 'Concept'),
      explanation: clampString(kc.explanation, 800, ''),
    })),
    formulasOrFrameworks: (note.formulasOrFrameworks ?? [])
      .map((f) => f.trim().slice(0, 500))
      .filter(Boolean)
      .slice(0, 12),
    highYieldTakeaways: (note.highYieldTakeaways ?? [])
      .map((t) => t.trim().slice(0, 500))
      .filter(Boolean)
      .slice(0, 10),
    relatedQuestionNumbers: (note.relatedQuestionNumbers ?? [])
      .map((n) => Math.round(Number(n)))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= BLUEPRINT_LIMITS.QUESTIONS_MAX)
      .slice(0, 15),
  };
}

export interface SanitizedPaperPayload {
  id: string;
  ownerId: string;
  courseCode: string;
  courseTitle: string;
  semesterLabel: string;
  difficulty: 'undergraduate' | 'honors' | 'applied';
  durationMinutes: number;
  totalMarks: number;
  generalInstructions: string[];
  sourceExcerpt: string;
  notes: StudyNoteUnit[];
  questions: ExamQuestion[];
  checkedCriterionIds: string[];
}

export function buildValidatedPaperPayload(
  paper: ExamPaper,
  ownerId: string,
  checkedCriterionIds: string[] = []
): SanitizedPaperPayload {
  const safeId = sanitizeId(paper.id, BLUEPRINT_LIMITS.ID_MAX);
  const safeOwnerId = sanitizeId(ownerId, BLUEPRINT_LIMITS.UID_MAX);
  const safeQuestions = (paper.questions ?? [])
    .slice(0, BLUEPRINT_LIMITS.QUESTIONS_MAX)
    .map(sanitizeQuestion);

  if (safeQuestions.length < BLUEPRINT_LIMITS.QUESTIONS_MIN) {
    throw new Error('Cannot save an examination paper with zero questions.');
  }

  const difficulty =
    paper.difficulty === 'honors' || paper.difficulty === 'applied'
      ? paper.difficulty
      : 'undergraduate';

  const durationMinutes = Math.min(
    BLUEPRINT_LIMITS.DURATION_MAX,
    Math.max(BLUEPRINT_LIMITS.DURATION_MIN, Math.round(Number(paper.durationMinutes) || 180))
  );

  const computedMarks = safeQuestions.reduce((sum, q) => sum + q.totalMarks, 0);
  const totalMarks = Math.min(
    BLUEPRINT_LIMITS.MARKS_MAX,
    Math.max(BLUEPRINT_LIMITS.MARKS_MIN, Math.round(computedMarks || 15))
  );

  const generalInstructions = (paper.generalInstructions ?? [])
    .map((i) => i.trim().slice(0, BLUEPRINT_LIMITS.STRING_LIST_ITEM_MAX))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.INSTRUCTIONS_MAX);

  const notes = (paper.notes ?? [])
    .slice(0, BLUEPRINT_LIMITS.NOTES_MAX)
    .map(sanitizeNote);

  return {
    id: safeId,
    ownerId: safeOwnerId,
    courseCode: clampString(paper.courseCode, BLUEPRINT_LIMITS.COURSE_CODE_MAX, 'END-SEM'),
    courseTitle: clampString(paper.courseTitle, BLUEPRINT_LIMITS.COURSE_TITLE_MAX, 'End Semester Examination'),
    semesterLabel: clampString(paper.semesterLabel, BLUEPRINT_LIMITS.SEMESTER_LABEL_MAX, 'End Semester Examination'),
    difficulty,
    durationMinutes,
    totalMarks,
    generalInstructions,
    sourceExcerpt: (paper.sourceExcerpt ?? '').trim().slice(0, BLUEPRINT_LIMITS.SOURCE_EXCERPT_MAX),
    notes,
    questions: safeQuestions,
    checkedCriterionIds: sanitizeCheckedCriterionIds(checkedCriterionIds),
  };
}
