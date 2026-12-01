export type DifficultyLevel = 'undergraduate' | 'honors' | 'applied';

export type MarksMode = '10' | '15' | '20' | 'mixed';

export type WorkspaceTab = 'paper' | 'notes' | 'sources' | 'saved';

export type PrintMode =
  | 'questions-only'
  | 'paper-with-answers'
  | 'notes-only'
  | 'full-pack';

export interface UploadedSourceFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  textContent?: string;
  base64Data?: string;
}

export interface GenerationRequest {
  courseTitle: string;
  sourceText: string;
  files: UploadedSourceFile[];
  questionCount: number;
  marksMode: MarksMode;
  difficulty: DifficultyLevel;
  includeNotes: boolean;
}

export interface MarkingSchemeCriterion {
  id: string;
  step: string;
  marks: number;
  expectation: string;
}

export interface AnswerSection {
  heading: string;
  content: string;
  keyPoints?: string[];
  formulaOrDiagram?: string;
}

export interface ExamQuestion {
  id: string;
  number: number;
  unit: string;
  bloomLevel: string;
  totalMarks: number;
  estimatedMinutes: number;
  questionText: string;
  subParts?: string[];
  markingScheme: MarkingSchemeCriterion[];
  answerSections: AnswerSection[];
  examinerTips: string[];
}

export interface NoteConcept {
  term: string;
  explanation: string;
}

export interface StudyNoteUnit {
  id: string;
  unitTitle: string;
  summary: string;
  keyConcepts: NoteConcept[];
  formulasOrFrameworks: string[];
  highYieldTakeaways: string[];
  relatedQuestionNumbers: number[];
}

export interface ExamPaper {
  id: string;
  courseCode: string;
  courseTitle: string;
  semesterLabel: string;
  difficulty: DifficultyLevel;
  durationMinutes: number;
  totalMarks: number;
  generalInstructions: string[];
  createdAt: string;
  sourceExcerpt: string;
  notes: StudyNoteUnit[];
  questions: ExamQuestion[];
}

export interface SampleSourcePreset {
  id: string;
  label: string;
  courseTitle: string;
  summary: string;
  sourceText: string;
}
