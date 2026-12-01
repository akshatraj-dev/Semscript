import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSelfCheckScore,
  estimateDurationMinutes,
  filterQuestionsByUnit,
  formatDuration,
  formatPaperToMarkdown,
  normalizeExamPaper,
  reconcileMarkingScheme,
  validateGenerationInput,
  validateSourceFile,
} from './examLogic';
import { DEFAULT_SAMPLE_PAPER } from '../data/samplePapers';

test('validateGenerationInput rejects empty text and no files', () => {
  const result = validateGenerationInput({
    sourceText: '   ',
    files: [],
    questionCount: 5,
  });
  assert.equal(result.valid, false);
  assert.match(result.error ?? '', /paste your syllabus/i);
});

test('validateGenerationInput rejects overly short text when no files attached', () => {
  const result = validateGenerationInput({
    sourceText: 'OS notes',
    files: [],
    questionCount: 5,
  });
  assert.equal(result.valid, false);
  assert.match(result.error ?? '', /30\+ characters/i);
});

test('validateGenerationInput accepts valid source text or attached PDF file', () => {
  const textValid = validateGenerationInput({
    sourceText: 'Unit 1: Process Scheduling, Deadlocks, Bankers Algorithm, Virtual Memory Paging and Demand Paging.',
    files: [],
    questionCount: 5,
  });
  assert.equal(textValid.valid, true);

  const fileValid = validateGenerationInput({
    sourceText: '',
    files: [
      {
        id: 'f1',
        name: 'syllabus.pdf',
        mimeType: 'application/pdf',
        size: 1024 * 50,
        base64Data: 'JVBERi0xLjQ=',
      },
    ],
    questionCount: 5,
  });
  assert.equal(fileValid.valid, true);
});

test('validateSourceFile rejects unsupported file types and oversized files', () => {
  const badExt = validateSourceFile({
    name: 'archive.zip',
    mimeType: 'application/zip',
    size: 500,
  });
  assert.equal(badExt.valid, false);

  const tooBig = validateSourceFile({
    name: 'notes.pdf',
    mimeType: 'application/pdf',
    size: 12 * 1024 * 1024,
  });
  assert.equal(tooBig.valid, false);
});

test('reconcileMarkingScheme guarantees exact total mark alignment', () => {
  const reconciled = reconcileMarkingScheme(
    [
      { id: 'c1', step: 'Definition', marks: 2, expectation: 'Define key term' },
      { id: 'c2', step: 'Derivation', marks: 5, expectation: 'Show full steps' },
      { id: 'c3', step: 'Example', marks: 2, expectation: 'Provide numeric trace' },
    ],
    15
  );
  const sum = reconciled.reduce((acc, item) => acc + item.marks, 0);
  assert.equal(sum, 15);
  assert.equal(reconciled.length, 3);
});

test('normalizeExamPaper computes totalMarks and reconciles schemes', () => {
  const normalized = normalizeExamPaper({
    courseCode: 'EE402',
    courseTitle: 'Control Systems',
    questions: [
      {
        unit: 'Unit 1',
        totalMarks: 15,
        questionText: 'Derive the transfer function and explain Routh-Hurwitz stability criterion.',
        markingScheme: [
          { id: 'a', step: 'Transfer function', marks: 4, expectation: 'Correct Laplace formulation' },
          { id: 'b', step: 'Routh array', marks: 6, expectation: 'Complete table and sign changes' },
        ],
      },
      {
        unit: 'Unit 2',
        totalMarks: 10,
        questionText: 'Compare Bode plot and Nyquist stability criteria.',
        markingScheme: [],
      },
    ],
  });

  assert.equal(normalized.totalMarks, 25);
  assert.equal(normalized.questions[0].markingScheme.reduce((s, c) => s + c.marks, 0), 15);
  assert.equal(normalized.questions[1].markingScheme.reduce((s, c) => s + c.marks, 0), 10);
  assert.equal(normalized.durationMinutes, estimateDurationMinutes(25));
});

test('calculateSelfCheckScore tallies checked marking scheme criteria accurately', () => {
  const q1 = DEFAULT_SAMPLE_PAPER.questions[0];
  const checked = new Set([q1.markingScheme[0].id, q1.markingScheme[1].id]);
  const expectedMarks = q1.markingScheme[0].marks + q1.markingScheme[1].marks;

  const score = calculateSelfCheckScore(DEFAULT_SAMPLE_PAPER.questions, checked);
  assert.equal(score.earnedMarks, expectedMarks);
  assert.equal(score.checkedCount, 2);
  assert.equal(score.totalMarks, DEFAULT_SAMPLE_PAPER.totalMarks);
});

test('filterQuestionsByUnit filters cleanly by unit and all', () => {
  const all = filterQuestionsByUnit(DEFAULT_SAMPLE_PAPER.questions, 'all');
  assert.equal(all.length, DEFAULT_SAMPLE_PAPER.questions.length);

  const firstUnit = DEFAULT_SAMPLE_PAPER.questions[0].unit;
  const filtered = filterQuestionsByUnit(DEFAULT_SAMPLE_PAPER.questions, firstUnit);
  assert.ok(filtered.length >= 1);
  assert.ok(filtered.every((q) => q.unit === firstUnit));
});

test('formatDuration and formatPaperToMarkdown format cleanly', () => {
  assert.equal(formatDuration(180), '3 Hours');
  assert.equal(formatDuration(150), '2h 30m');

  const mdNoAnswers = formatPaperToMarkdown(DEFAULT_SAMPLE_PAPER, false);
  assert.match(mdNoAnswers, /CS301: Operating Systems/);
  assert.doesNotMatch(mdNoAnswers, /#### Marking Scheme/);

  const mdWithAnswers = formatPaperToMarkdown(DEFAULT_SAMPLE_PAPER, true);
  assert.match(mdWithAnswers, /#### Marking Scheme/);
  assert.match(mdWithAnswers, /#### Model Answer/);
});
