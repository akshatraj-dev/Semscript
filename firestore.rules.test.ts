import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');
const DRAFT_PATH = path.resolve(process.cwd(), 'DRAFT_firestore.rules');

function readActiveRules(): string {
  if (fs.existsSync(RULES_PATH)) return fs.readFileSync(RULES_PATH, 'utf8');
  return fs.readFileSync(DRAFT_PATH, 'utf8');
}

interface AuthContext {
  uid: string;
  emailVerified: boolean;
}

interface PaperPayload {
  id?: unknown;
  ownerId?: unknown;
  courseCode?: unknown;
  courseTitle?: unknown;
  semesterLabel?: unknown;
  difficulty?: unknown;
  durationMinutes?: unknown;
  totalMarks?: unknown;
  generalInstructions?: unknown;
  sourceExcerpt?: unknown;
  notes?: unknown;
  questions?: unknown;
  checkedCriterionIds?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
  [extra: string]: unknown;
}

const VALID_ID = /^[a-zA-Z0-9_-]+$/;
const ALLOWED_KEYS = new Set([
  'id',
  'ownerId',
  'courseCode',
  'courseTitle',
  'semesterLabel',
  'difficulty',
  'durationMinutes',
  'totalMarks',
  'generalInstructions',
  'sourceExcerpt',
  'notes',
  'questions',
  'checkedCriterionIds',
  'createdAt',
  'updatedAt',
]);

// Mirror evaluator verifying all 12 Dirty Dozen payloads against our rule invariants
function evaluatePaperWrite(params: {
  op: 'create' | 'update' | 'get' | 'list';
  auth: AuthContext | null;
  userId: string;
  paperId?: string;
  parentExists: boolean;
  nowTimestamp: number;
  existingDoc?: PaperPayload;
  incomingDoc?: PaperPayload;
}): 'ALLOW' | 'PERMISSION_DENIED' {
  const { op, auth, userId, paperId, parentExists, nowTimestamp, existingDoc, incomingDoc } = params;
  if (!auth || !auth.emailVerified || auth.uid !== userId) return 'PERMISSION_DENIED';
  if (!VALID_ID.test(userId) || userId.length > 128) return 'PERMISSION_DENIED';

  if (op === 'list') {
    if (!existingDoc || existingDoc.ownerId !== auth.uid) return 'PERMISSION_DENIED';
    return 'ALLOW';
  }

  if (!paperId || !VALID_ID.test(paperId) || paperId.length > 80) return 'PERMISSION_DENIED';

  if (op === 'get') {
    if (!parentExists || !existingDoc || existingDoc.ownerId !== auth.uid) return 'PERMISSION_DENIED';
    return 'ALLOW';
  }

  if (!incomingDoc) return 'PERMISSION_DENIED';
  const keys = Object.keys(incomingDoc);
  if (keys.length !== ALLOWED_KEYS.size || !keys.every((k) => ALLOWED_KEYS.has(k))) {
    return 'PERMISSION_DENIED';
  }

  if (
    typeof incomingDoc.id !== 'string' ||
    incomingDoc.id !== paperId ||
    typeof incomingDoc.ownerId !== 'string' ||
    incomingDoc.ownerId !== auth.uid ||
    incomingDoc.ownerId !== userId ||
    typeof incomingDoc.courseCode !== 'string' ||
    incomingDoc.courseCode.length < 1 ||
    incomingDoc.courseCode.length > 40 ||
    typeof incomingDoc.courseTitle !== 'string' ||
    incomingDoc.courseTitle.length < 1 ||
    incomingDoc.courseTitle.length > 180 ||
    typeof incomingDoc.semesterLabel !== 'string' ||
    incomingDoc.semesterLabel.length < 1 ||
    incomingDoc.semesterLabel.length > 140 ||
    !['undergraduate', 'honors', 'applied'].includes(String(incomingDoc.difficulty)) ||
    typeof incomingDoc.durationMinutes !== 'number' ||
    incomingDoc.durationMinutes < 30 ||
    incomingDoc.durationMinutes > 360 ||
    typeof incomingDoc.totalMarks !== 'number' ||
    incomingDoc.totalMarks < 5 ||
    incomingDoc.totalMarks > 500 ||
    !Array.isArray(incomingDoc.generalInstructions) ||
    incomingDoc.generalInstructions.length > 10 ||
    typeof incomingDoc.sourceExcerpt !== 'string' ||
    incomingDoc.sourceExcerpt.length > 1000 ||
    !Array.isArray(incomingDoc.notes) ||
    incomingDoc.notes.length > 12 ||
    !Array.isArray(incomingDoc.questions) ||
    incomingDoc.questions.length < 1 ||
    incomingDoc.questions.length > 15 ||
    !Array.isArray(incomingDoc.checkedCriterionIds) ||
    incomingDoc.checkedCriterionIds.length > 200 ||
    (incomingDoc.checkedCriterionIds.length > 0 && typeof incomingDoc.checkedCriterionIds[0] !== 'string')
  ) {
    return 'PERMISSION_DENIED';
  }

  if (op === 'create') {
    if (!parentExists) return 'PERMISSION_DENIED';
    if (incomingDoc.createdAt !== nowTimestamp || incomingDoc.updatedAt !== nowTimestamp) {
      return 'PERMISSION_DENIED';
    }
    return 'ALLOW';
  }

  // update
  if (!parentExists || !existingDoc || existingDoc.ownerId !== auth.uid) return 'PERMISSION_DENIED';
  if (
    incomingDoc.id !== existingDoc.id ||
    incomingDoc.ownerId !== existingDoc.ownerId ||
    incomingDoc.createdAt !== existingDoc.createdAt ||
    incomingDoc.updatedAt !== nowTimestamp
  ) {
    return 'PERMISSION_DENIED';
  }

  const changedKeys = keys.filter(
    (k) => JSON.stringify(incomingDoc[k]) !== JSON.stringify(existingDoc[k])
  );
  if (!changedKeys.every((k) => k === 'checkedCriterionIds' || k === 'updatedAt')) {
    return 'PERMISSION_DENIED';
  }
  return 'ALLOW';
}

const NOW = 1700000000;
const VALID_DOC: PaperPayload = {
  id: 'paper-1',
  ownerId: 'alice',
  courseCode: 'CS301',
  courseTitle: 'Operating Systems',
  semesterLabel: 'End Semester Examination',
  difficulty: 'undergraduate',
  durationMinutes: 180,
  totalMarks: 75,
  generalInstructions: ['Answer all questions.'],
  sourceExcerpt: 'OS syllabus excerpt',
  notes: [{ unitTitle: 'Unit 1' }],
  questions: [{ number: 1, totalMarks: 15 }],
  checkedCriterionIds: ['c1'],
  createdAt: NOW,
  updatedAt: NOW,
};

test('Rules file structurally contains all Eight Pillars gates', () => {
  const rules = readActiveRules();
  assert.match(rules, /rules_version = '2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /function isValidExamPaper\(/);
  assert.match(rules, /existsAfter\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(\['checkedCriterionIds', 'updatedAt'\]\)/);
  assert.match(rules, /allow list: if isOwner\(userId\)/);
});

test('Dirty Dozen Payloads 1-12 all return PERMISSION_DENIED', () => {
  const alice: AuthContext = { uid: 'alice', emailVerified: true };
  const bob: AuthContext = { uid: 'bob', emailVerified: true };

  // 1. Unauthenticated read
  assert.equal(
    evaluatePaperWrite({ op: 'get', auth: null, userId: 'alice', paperId: 'paper-1', parentExists: true, nowTimestamp: NOW, existingDoc: VALID_DOC }),
    'PERMISSION_DENIED'
  );

  // 2. Unverified email spoof
  assert.equal(
    evaluatePaperWrite({ op: 'create', auth: { uid: 'alice', emailVerified: false }, userId: 'alice', paperId: 'paper-1', parentExists: true, nowTimestamp: NOW, incomingDoc: VALID_DOC }),
    'PERMISSION_DENIED'
  );

  // 3. Cross-user identity spoofing
  assert.equal(
    evaluatePaperWrite({ op: 'create', auth: bob, userId: 'alice', paperId: 'paper-1', parentExists: true, nowTimestamp: NOW, incomingDoc: VALID_DOC }),
    'PERMISSION_DENIED'
  );

  // 4. Orphaned paper creation (missing parent user doc)
  assert.equal(
    evaluatePaperWrite({ op: 'create', auth: alice, userId: 'alice', paperId: 'paper-1', parentExists: false, nowTimestamp: NOW, incomingDoc: VALID_DOC }),
    'PERMISSION_DENIED'
  );

  // 5. Shadow/ghost field injection
  assert.equal(
    evaluatePaperWrite({ op: 'create', auth: alice, userId: 'alice', paperId: 'paper-1', parentExists: true, nowTimestamp: NOW, incomingDoc: { ...VALID_DOC, isAdmin: true } }),
    'PERMISSION_DENIED'
  );

  // 6. ID poisoning attack
  assert.equal(
    evaluatePaperWrite({ op: 'create', auth: alice, userId: 'alice', paperId: '../admin', parentExists: true, nowTimestamp: NOW, incomingDoc: { ...VALID_DOC, id: '../admin' } }),
    'PERMISSION_DENIED'
  );

  // 7. Oversized string denial-of-wallet payload
  assert.equal(
    evaluatePaperWrite({ op: 'create', auth: alice, userId: 'alice', paperId: 'paper-1', parentExists: true, nowTimestamp: NOW, incomingDoc: { ...VALID_DOC, courseTitle: 'A'.repeat(250) } }),
    'PERMISSION_DENIED'
  );

  // 8. Unbounded array exhaustion
  assert.equal(
    evaluatePaperWrite({ op: 'create', auth: alice, userId: 'alice', paperId: 'paper-1', parentExists: true, nowTimestamp: NOW, incomingDoc: { ...VALID_DOC, checkedCriterionIds: Array.from({ length: 205 }, (_, i) => `c${i}`) } }),
    'PERMISSION_DENIED'
  );

  // 9. Client timestamp tampering
  assert.equal(
    evaluatePaperWrite({ op: 'create', auth: alice, userId: 'alice', paperId: 'paper-1', parentExists: true, nowTimestamp: NOW, incomingDoc: { ...VALID_DOC, createdAt: NOW - 500 } }),
    'PERMISSION_DENIED'
  );

  // 10. Immutable field tampering on update
  assert.equal(
    evaluatePaperWrite({ op: 'update', auth: alice, userId: 'alice', paperId: 'paper-1', parentExists: true, nowTimestamp: NOW + 10, existingDoc: VALID_DOC, incomingDoc: { ...VALID_DOC, courseTitle: 'Hacked', updatedAt: NOW + 10 } }),
    'PERMISSION_DENIED'
  );

  // 11. Value poisoning on allowed update key
  assert.equal(
    evaluatePaperWrite({ op: 'update', auth: alice, userId: 'alice', paperId: 'paper-1', parentExists: true, nowTimestamp: NOW + 10, existingDoc: VALID_DOC, incomingDoc: { ...VALID_DOC, checkedCriterionIds: [12345], updatedAt: NOW + 10 } }),
    'PERMISSION_DENIED'
  );

  // 12. Cross-user list query scraping
  assert.equal(
    evaluatePaperWrite({ op: 'list', auth: bob, userId: 'alice', parentExists: true, nowTimestamp: NOW, existingDoc: VALID_DOC }),
    'PERMISSION_DENIED'
  );

  // Valid create and valid updateChecks succeed
  assert.equal(
    evaluatePaperWrite({ op: 'create', auth: alice, userId: 'alice', paperId: 'paper-1', parentExists: true, nowTimestamp: NOW, incomingDoc: VALID_DOC }),
    'ALLOW'
  );
  assert.equal(
    evaluatePaperWrite({ op: 'update', auth: alice, userId: 'alice', paperId: 'paper-1', parentExists: true, nowTimestamp: NOW + 10, existingDoc: VALID_DOC, incomingDoc: { ...VALID_DOC, checkedCriterionIds: ['c1', 'c2'], updatedAt: NOW + 10 } }),
    'ALLOW'
  );
});

test('buildValidatedPaperPayload clamps oversized fields to match firebase-blueprint.json & firestore.rules', async () => {
  const { buildValidatedPaperPayload } = await import('./src/services/firestorePayload');
  const { DEFAULT_SAMPLE_PAPER } = await import('./src/data/samplePapers');

  const dirtyPaper = {
    ...DEFAULT_SAMPLE_PAPER,
    id: 'bad/id with spaces!! ' + 'x'.repeat(120),
    courseCode: 'CS'.repeat(40),
    courseTitle: 'T'.repeat(250),
    sourceExcerpt: 'S'.repeat(1500),
  };

  const payload = buildValidatedPaperPayload(dirtyPaper, 'alice_123', ['c1', 'c1', 'c2']);
  const result = evaluatePaperWrite({
    op: 'create',
    auth: { uid: 'alice_123', emailVerified: true },
    userId: 'alice_123',
    paperId: payload.id,
    parentExists: true,
    nowTimestamp: NOW,
    incomingDoc: { ...payload, createdAt: NOW, updatedAt: NOW },
  });

  assert.equal(result, 'ALLOW');
  assert.ok(payload.id.length <= 80);
  assert.ok(payload.courseCode.length <= 40);
  assert.ok(payload.courseTitle.length <= 180);
  assert.ok(payload.sourceExcerpt.length <= 1000);
  assert.deepEqual(payload.checkedCriterionIds, ['c1', 'c2']);
});

