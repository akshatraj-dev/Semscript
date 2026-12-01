import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { ExamPaper } from '../types/exam';
import {
  BLUEPRINT_LIMITS,
  buildValidatedPaperPayload,
  clampString,
  sanitizeCheckedCriterionIds,
  sanitizeId,
} from './firestorePayload';

export interface CloudPapersSnapshot {
  papers: ExamPaper[];
  checkedByPaper: Record<string, string[]>;
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
}

export async function ensureUserProfile(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const displayName = clampString(
    user.displayName ?? user.email?.split('@')[0],
    BLUEPRINT_LIMITS.DISPLAY_NAME_MAX,
    'Student'
  );

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const batch = writeBatch(db);
      batch.set(userRef, {
        uid: user.uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeToUserPapers(
  userId: string,
  onData: (snapshot: CloudPapersSnapshot) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const papersPath = `users/${userId}/papers`;
  const papersRef = collection(db, 'users', userId, 'papers');
  const q = query(papersRef, where('ownerId', '==', userId));

  return onSnapshot(
    q,
    (querySnapshot) => {
      const items: { paper: ExamPaper; checkedIds: string[]; sortMs: number }[] = [];

      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const createdIso = timestampToIso(data.createdAt);
        const sortMs =
          data.createdAt instanceof Timestamp
            ? data.createdAt.toMillis()
            : Date.parse(createdIso) || 0;

        const paper: ExamPaper = {
          id: typeof data.id === 'string' ? data.id : docSnap.id,
          courseCode: String(data.courseCode ?? 'END-SEM'),
          courseTitle: String(data.courseTitle ?? 'End Semester Examination'),
          semesterLabel: String(data.semesterLabel ?? 'End Semester Examination'),
          difficulty:
            data.difficulty === 'honors' || data.difficulty === 'applied'
              ? data.difficulty
              : 'undergraduate',
          durationMinutes: Number(data.durationMinutes) || 180,
          totalMarks: Number(data.totalMarks) || 75,
          generalInstructions: Array.isArray(data.generalInstructions)
            ? data.generalInstructions.map(String)
            : [],
          createdAt: createdIso,
          sourceExcerpt: String(data.sourceExcerpt ?? ''),
          notes: Array.isArray(data.notes) ? data.notes : [],
          questions: Array.isArray(data.questions) ? data.questions : [],
        };

        const checkedIds = Array.isArray(data.checkedCriterionIds)
          ? data.checkedCriterionIds.map(String)
          : [];

        items.push({ paper, checkedIds, sortMs });
      });

      items.sort((a, b) => b.sortMs - a.sortMs);

      const checkedByPaper: Record<string, string[]> = {};
      const papers: ExamPaper[] = [];
      for (const item of items) {
        papers.push(item.paper);
        checkedByPaper[item.paper.id] = item.checkedIds;
      }

      onData({ papers, checkedByPaper });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, papersPath);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        } else {
          throw wrapped;
        }
      }
    }
  );
}

export async function savePaperToCloud(
  user: User,
  paper: ExamPaper,
  checkedCriterionIds: string[] = []
): Promise<ExamPaper> {
  const payload = buildValidatedPaperPayload(paper, user.uid, checkedCriterionIds);
  const userRef = doc(db, 'users', user.uid);
  const paperPath = `users/${user.uid}/papers/${payload.id}`;
  const paperRef = doc(db, 'users', user.uid, 'papers', payload.id);

  try {
    const userSnap = await getDoc(userRef);
    const batch = writeBatch(db);

    if (!userSnap.exists()) {
      const displayName = clampString(
        user.displayName ?? user.email?.split('@')[0],
        BLUEPRINT_LIMITS.DISPLAY_NAME_MAX,
        'Student'
      );
      batch.set(userRef, {
        uid: user.uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(paperRef, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      ...paper,
      id: payload.id,
      courseCode: payload.courseCode,
      courseTitle: payload.courseTitle,
      semesterLabel: payload.semesterLabel,
      difficulty: payload.difficulty,
      durationMinutes: payload.durationMinutes,
      totalMarks: payload.totalMarks,
      generalInstructions: payload.generalInstructions,
      sourceExcerpt: payload.sourceExcerpt,
      notes: payload.notes,
      questions: payload.questions,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, paperPath);
  }
}

export async function updatePaperChecksInCloud(
  userId: string,
  paperId: string,
  checkedIds: string[]
): Promise<void> {
  const safePaperId = sanitizeId(paperId, BLUEPRINT_LIMITS.ID_MAX);
  const paperPath = `users/${userId}/papers/${safePaperId}`;
  const paperRef = doc(db, 'users', userId, 'papers', safePaperId);

  try {
    await updateDoc(paperRef, {
      checkedCriterionIds: sanitizeCheckedCriterionIds(checkedIds),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, paperPath);
  }
}

export async function deletePaperFromCloud(userId: string, paperId: string): Promise<void> {
  const safePaperId = sanitizeId(paperId, BLUEPRINT_LIMITS.ID_MAX);
  const paperPath = `users/${userId}/papers/${safePaperId}`;
  const paperRef = doc(db, 'users', userId, 'papers', safePaperId);

  try {
    await deleteDoc(paperRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, paperPath);
  }
}
