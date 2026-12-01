import type {
  DifficultyLevel,
  ExamPaper,
  ExamQuestion,
  GenerationRequest,
  MarkingSchemeCriterion,
  StudyNoteUnit,
  UploadedSourceFile,
} from '../types/exam';

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB per source file
export const MAX_TOTAL_FILES = 5;

export const ALLOWED_MIME_TYPES = new Set([
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateSourceFile(file: Pick<UploadedSourceFile, 'name' | 'mimeType' | 'size'>): ValidationResult {
  if (file.size <= 0) {
    return { valid: false, error: `File "${file.name}" is empty.` };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File "${file.name}" exceeds the 10 MB size limit.`,
    };
  }
  const lowerName = file.name.toLowerCase();
  const hasAllowedExtension =
    lowerName.endsWith('.txt') ||
    lowerName.endsWith('.md') ||
    lowerName.endsWith('.pdf') ||
    lowerName.endsWith('.png') ||
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.webp');

  if (!ALLOWED_MIME_TYPES.has(file.mimeType) && !hasAllowedExtension) {
    return {
      valid: false,
      error: `File "${file.name}" is not supported. Upload TXT, MD, PDF, PNG, JPG, or WEBP files.`,
    };
  }

  return { valid: true };
}

export function validateGenerationInput(input: Pick<GenerationRequest, 'sourceText' | 'files' | 'questionCount'>): ValidationResult {
  const trimmedText = (input.sourceText ?? '').trim();
  const files = input.files ?? [];

  if (trimmedText.length === 0 && files.length === 0) {
    return {
      valid: false,
      error: 'Please paste your syllabus or lecture notes, or attach at least one source file.',
    };
  }

  if (trimmedText.length > 0 && trimmedText.length < 30 && files.length === 0) {
    return {
      valid: false,
      error: 'Please provide at least a short syllabus outline or topic notes (30+ characters) so exam questions stay grounded in your sources.',
    };
  }

  if (files.length > MAX_TOTAL_FILES) {
    return {
      valid: false,
      error: `You can attach at most ${MAX_TOTAL_FILES} source files at once.`,
    };
  }

  for (const file of files) {
    const fileCheck = validateSourceFile(file);
    if (!fileCheck.valid) {
      return fileCheck;
    }
  }

  if (!Number.isInteger(input.questionCount) || input.questionCount < 1 || input.questionCount > 12) {
    return {
      valid: false,
      error: 'Question count must be between 1 and 12.',
    };
  }

  return { valid: true };
}

export function reconcileMarkingScheme(
  criteria: MarkingSchemeCriterion[],
  targetTotalMarks: number
): MarkingSchemeCriterion[] {
  const safeTarget = Math.max(2, Math.round(targetTotalMarks));
  if (!criteria || criteria.length === 0) {
    return [
      {
        id: 'ms-default-1',
        step: 'Core Concept & Formal Definition',
        marks: Math.max(1, Math.round(safeTarget * 0.25)),
        expectation: 'Clear explanation of foundational concepts and precise terminology.',
      },
      {
        id: 'ms-default-2',
        step: 'Detailed Analysis, Derivation, or Mechanism',
        marks: Math.max(1, Math.round(safeTarget * 0.5)),
        expectation: 'Step-by-step reasoning, supporting diagram/formula, and logical structure.',
      },
      {
        id: 'ms-default-3',
        step: 'Applied Example & Critical Evaluation',
        marks: Math.max(
          1,
          safeTarget - Math.max(1, Math.round(safeTarget * 0.25)) - Math.max(1, Math.round(safeTarget * 0.5))
        ),
        expectation: 'Concrete case study, edge cases, or comparative trade-off summary.',
      },
    ];
  }

  const normalized = criteria.map((item, idx) => ({
    id: item.id?.trim() || `ms-${idx + 1}`,
    step: item.step?.trim() || `Criterion ${idx + 1}`,
    marks: Math.max(0.5, Number(item.marks) || 1),
    expectation: item.expectation?.trim() || 'Demonstrates accurate understanding with relevant terminology.',
  }));

  const currentSum = normalized.reduce((acc, item) => acc + item.marks, 0);
  if (Math.abs(currentSum - safeTarget) < 0.01) {
    return normalized;
  }

  // Scale proportionally to integer or half-mark increments while guaranteeing exact sum
  const scaled = normalized.map((item) => ({
    ...item,
    marks: Math.max(1, Math.round((item.marks / currentSum) * safeTarget)),
  }));

  let scaledSum = scaled.reduce((acc, item) => acc + item.marks, 0);
  let cursor = scaled.length - 1;
  while (scaledSum !== safeTarget && cursor >= 0) {
    if (scaledSum < safeTarget) {
      scaled[cursor].marks += 1;
      scaledSum += 1;
    } else if (scaled[cursor].marks > 1) {
      scaled[cursor].marks -= 1;
      scaledSum -= 1;
    } else {
      cursor -= 1;
      continue;
    }
    cursor = cursor === 0 ? scaled.length - 1 : cursor - 1;
  }

  return scaled;
}

export function estimateDurationMinutes(totalMarks: number): number {
  if (totalMarks <= 0) return 60;
  // Standard college end-sem pacing: ~2.4 minutes per mark, rounded up to nearest 15 mins (min 60, max 240)
  const raw = Math.ceil((totalMarks * 2.4) / 15) * 15;
  return Math.min(240, Math.max(60, raw));
}

export function normalizeExamPaper(
  raw: Omit<Partial<ExamPaper>, 'questions' | 'notes'> & {
    questions?: Partial<ExamQuestion>[];
    notes?: Partial<StudyNoteUnit>[];
  },
  fallback: {
    courseTitle?: string;
    difficulty?: DifficultyLevel;
    sourceExcerpt?: string;
  } = {}
): ExamPaper {
  const paperId = raw.id?.trim() || `paper-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const questions: ExamQuestion[] = (raw.questions ?? []).map((q, idx) => {
    const number = idx + 1;
    const totalMarks = Math.max(5, Math.round(Number(q.totalMarks) || 15));
    const qId = q.id?.trim() || `${paperId}-q${number}`;
    const rawScheme = (q.markingScheme ?? []).map((c, cIdx) => ({
      id: c.id?.trim() || `${qId}-ms${cIdx + 1}`,
      step: c.step ?? '',
      marks: Number(c.marks) || 1,
      expectation: c.expectation ?? '',
    }));

    return {
      id: qId,
      number,
      unit: q.unit?.trim() || `Unit ${Math.min(idx + 1, 5)}`,
      bloomLevel: q.bloomLevel?.trim() || 'Analysis & Evaluation',
      totalMarks,
      estimatedMinutes: Math.max(10, Math.round(Number(q.estimatedMinutes) || totalMarks * 2)),
      questionText: q.questionText?.trim() || 'Discuss the core theoretical and applied aspects of this topic.',
      subParts: Array.isArray(q.subParts) ? q.subParts.map((s) => s.trim()).filter(Boolean) : [],
      markingScheme: reconcileMarkingScheme(rawScheme, totalMarks),
      answerSections:
        Array.isArray(q.answerSections) && q.answerSections.length > 0
          ? q.answerSections.map((sec) => ({
              heading: sec.heading?.trim() || 'Model Solution',
              content: sec.content?.trim() || '',
              keyPoints: Array.isArray(sec.keyPoints)
                ? sec.keyPoints.map((p) => p.trim()).filter(Boolean)
                : [],
              formulaOrDiagram: sec.formulaOrDiagram?.trim() || undefined,
            }))
          : [
              {
                heading: 'Model Solution',
                content: 'Structured model answer based on the course material.',
                keyPoints: [],
              },
            ],
      examinerTips: Array.isArray(q.examinerTips)
        ? q.examinerTips.map((t) => t.trim()).filter(Boolean)
        : [],
    };
  });

  const totalMarks = questions.reduce((sum, q) => sum + q.totalMarks, 0);
  const durationMinutes =
    raw.durationMinutes && raw.durationMinutes >= 45
      ? Math.round(raw.durationMinutes)
      : estimateDurationMinutes(totalMarks);

  const notes: StudyNoteUnit[] = (raw.notes ?? []).map((note, idx) => ({
    id: note.id?.trim() || `${paperId}-note-${idx + 1}`,
    unitTitle: note.unitTitle?.trim() || `Unit ${idx + 1}`,
    summary: note.summary?.trim() || '',
    keyConcepts: Array.isArray(note.keyConcepts)
      ? note.keyConcepts
          .filter((kc) => kc && (kc.term || kc.explanation))
          .map((kc) => ({
            term: kc.term?.trim() || 'Concept',
            explanation: kc.explanation?.trim() || '',
          }))
      : [],
    formulasOrFrameworks: Array.isArray(note.formulasOrFrameworks)
      ? note.formulasOrFrameworks.map((f) => f.trim()).filter(Boolean)
      : [],
    highYieldTakeaways: Array.isArray(note.highYieldTakeaways)
      ? note.highYieldTakeaways.map((t) => t.trim()).filter(Boolean)
      : [],
    relatedQuestionNumbers: Array.isArray(note.relatedQuestionNumbers)
      ? note.relatedQuestionNumbers
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= questions.length)
      : [],
  }));

  const defaultInstructions = [
    `Answer all ${questions.length} long-answer questions clearly with structured headings and labeled diagrams where relevant.`,
    'Marks for each section are indicated against the question. Refer to the marking scheme inside each answer to self-grade.',
    'Support theoretical derivations and claims with concrete examples, equations, or comparative tables.',
  ];

  return {
    id: paperId,
    courseCode: raw.courseCode?.trim() || 'END-SEM',
    courseTitle: raw.courseTitle?.trim() || fallback.courseTitle?.trim() || 'End Semester Examination',
    semesterLabel: raw.semesterLabel?.trim() || 'End Semester Examination',
    difficulty: raw.difficulty || fallback.difficulty || 'undergraduate',
    durationMinutes,
    totalMarks,
    generalInstructions:
      Array.isArray(raw.generalInstructions) && raw.generalInstructions.length > 0
        ? raw.generalInstructions.map((i) => i.trim()).filter(Boolean)
        : defaultInstructions,
    createdAt: raw.createdAt || new Date().toISOString(),
    sourceExcerpt: raw.sourceExcerpt?.trim() || fallback.sourceExcerpt?.trim() || '',
    notes,
    questions,
  };
}

export function getUniqueUnits(questions: ExamQuestion[]): string[] {
  const seen = new Set<string>();
  const units: string[] = [];
  for (const q of questions) {
    if (!seen.has(q.unit)) {
      seen.add(q.unit);
      units.push(q.unit);
    }
  }
  return units;
}

export function filterQuestionsByUnit(questions: ExamQuestion[], unitFilter: string): ExamQuestion[] {
  if (!unitFilter || unitFilter === 'all') {
    return questions;
  }
  return questions.filter((q) => q.unit === unitFilter);
}

export interface SelfCheckSummary {
  earnedMarks: number;
  totalMarks: number;
  checkedCount: number;
  totalCriteria: number;
  percentage: number;
}

export function calculateSelfCheckScore(
  questions: ExamQuestion[],
  checkedCriterionIds: ReadonlySet<string>
): SelfCheckSummary {
  let earnedMarks = 0;
  let totalMarks = 0;
  let checkedCount = 0;
  let totalCriteria = 0;

  for (const q of questions) {
    totalMarks += q.totalMarks;
    for (const criterion of q.markingScheme) {
      totalCriteria += 1;
      if (checkedCriterionIds.has(criterion.id)) {
        earnedMarks += criterion.marks;
        checkedCount += 1;
      }
    }
  }

  const percentage = totalMarks > 0 ? Math.round((earnedMarks / totalMarks) * 100) : 0;
  return {
    earnedMarks,
    totalMarks,
    checkedCount,
    totalCriteria,
    percentage,
  };
}

export function formatDuration(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} mins`;
  if (mins === 0) return `${hrs} ${hrs === 1 ? 'Hour' : 'Hours'}`;
  return `${hrs}h ${mins}m`;
}

export function formatPaperToMarkdown(paper: ExamPaper, includeAnswers: boolean): string {
  const lines: string[] = [];
  lines.push(`# ${paper.courseCode}: ${paper.courseTitle}`);
  lines.push(`${paper.semesterLabel} · Duration: ${formatDuration(paper.durationMinutes)} · Total Marks: ${paper.totalMarks}`);
  lines.push('');

  if (paper.notes.length > 0) {
    lines.push('## Possible Revision Notes');
    lines.push('');
    for (const unit of paper.notes) {
      lines.push(`### ${unit.unitTitle}`);
      lines.push(unit.summary);
      lines.push('');
      if (unit.keyConcepts.length > 0) {
        lines.push('**Key Concepts:**');
        for (const c of unit.keyConcepts) {
          lines.push(`- **${c.term}**: ${c.explanation}`);
        }
        lines.push('');
      }
      if (unit.formulasOrFrameworks.length > 0) {
        lines.push('**Core Formulas & Frameworks:**');
        for (const f of unit.formulasOrFrameworks) {
          lines.push(`- \`${f}\``);
        }
        lines.push('');
      }
    }
  }

  lines.push('## Long Answer Questions');
  lines.push('');
  for (const q of paper.questions) {
    lines.push(`### Q${q.number}. [${q.totalMarks} Marks] (${q.unit})`);
    lines.push(q.questionText);
    if (q.subParts && q.subParts.length > 0) {
      for (const part of q.subParts) {
        lines.push(`- ${part}`);
      }
    }
    lines.push('');

    if (includeAnswers) {
      lines.push('#### Marking Scheme');
      for (const item of q.markingScheme) {
        lines.push(`- **${item.step} (${item.marks} Marks)**: ${item.expectation}`);
      }
      lines.push('');
      lines.push('#### Model Answer');
      for (const sec of q.answerSections) {
        lines.push(`**${sec.heading}**`);
        lines.push(sec.content);
        if (sec.keyPoints && sec.keyPoints.length > 0) {
          for (const kp of sec.keyPoints) {
            lines.push(`- ${kp}`);
          }
        }
        if (sec.formulaOrDiagram) {
          lines.push('```');
          lines.push(sec.formulaOrDiagram);
          lines.push('```');
        }
        lines.push('');
      }
    }
  }

  return lines.join('\n').trim();
}
