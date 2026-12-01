import { GoogleGenAI, ThinkingLevel, Type, type Part } from '@google/genai';
import type { ExamPaper, GenerationRequest } from '../types/exam';
import { normalizeExamPaper } from '../utils/examLogic';

const MODEL_NAME = 'gemini-4-hydrogen';

function createClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please verify your API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const EXAM_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    courseCode: {
      type: Type.STRING,
      description: 'Short university course code inferred from the source (e.g., CS301, BIO204, ECON210).',
    },
    courseTitle: {
      type: Type.STRING,
      description: 'Full subject or course title.',
    },
    semesterLabel: {
      type: Type.STRING,
      description: 'Formal examination label such as "End Semester Examination".',
    },
    generalInstructions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 concise university examination instructions for students.',
    },
    notes: {
      type: Type.ARRAY,
      description: 'Structured high-yield revision notes grouped by unit or topic derived strictly from the provided source material.',
      items: {
        type: Type.OBJECT,
        properties: {
          unitTitle: { type: Type.STRING },
          summary: { type: Type.STRING },
          keyConcepts: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['term', 'explanation'],
            },
          },
          formulasOrFrameworks: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          highYieldTakeaways: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          relatedQuestionNumbers: {
            type: Type.ARRAY,
            items: { type: Type.INTEGER },
          },
        },
        required: [
          'unitTitle',
          'summary',
          'keyConcepts',
          'formulasOrFrameworks',
          'highYieldTakeaways',
          'relatedQuestionNumbers',
        ],
      },
    },
    questions: {
      type: Type.ARRAY,
      description: 'College end-semester long answer examination questions with exact marking schemes and comprehensive model answers.',
      items: {
        type: Type.OBJECT,
        properties: {
          unit: {
            type: Type.STRING,
            description: 'Unit or module name matching the notes.',
          },
          bloomLevel: {
            type: Type.STRING,
            description: 'Cognitive level such as "Analysis & Synthesis", "Derivation & Application", or "Critical Evaluation".',
          },
          totalMarks: {
            type: Type.INTEGER,
            description: 'Total marks allocated to this long answer question (e.g., 10, 15, or 20).',
          },
          estimatedMinutes: {
            type: Type.INTEGER,
            description: 'Recommended writing time in minutes.',
          },
          questionText: {
            type: Type.STRING,
            description: 'The main long-answer university examination question stem.',
          },
          subParts: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Optional structured sub-parts labeled (a), (b), (c) typical of college end-semester papers.',
          },
          markingScheme: {
            type: Type.ARRAY,
            description: 'Detailed rubric criteria whose marks sum EXACTLY to totalMarks.',
            items: {
              type: Type.OBJECT,
              properties: {
                step: { type: Type.STRING },
                marks: { type: Type.NUMBER },
                expectation: { type: Type.STRING },
              },
              required: ['step', 'marks', 'expectation'],
            },
          },
          answerSections: {
            type: Type.ARRAY,
            description: 'Full, authoritative model answer organized into clear exam-ready sections corresponding to the sub-parts and marking scheme.',
            items: {
              type: Type.OBJECT,
              properties: {
                heading: { type: Type.STRING },
                content: { type: Type.STRING },
                keyPoints: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                formulaOrDiagram: {
                  type: Type.STRING,
                  description: 'Optional plain-text equation derivation, table, or clean ASCII schematic diagram.',
                },
              },
              required: ['heading', 'content'],
            },
          },
          examinerTips: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '1-2 concise tips on how examiners award full marks or common student pitfalls.',
          },
        },
        required: [
          'unit',
          'bloomLevel',
          'totalMarks',
          'estimatedMinutes',
          'questionText',
          'markingScheme',
          'answerSections',
          'examinerTips',
        ],
      },
    },
  },
  required: ['courseCode', 'courseTitle', 'semesterLabel', 'generalInstructions', 'notes', 'questions'],
};

function buildPrompt(req: GenerationRequest): string {
  const marksInstruction =
    req.marksMode === 'mixed'
      ? 'Use a realistic college end-semester mix of 10-mark and 15-mark long answer questions.'
      : `Every long answer question must carry exactly ${req.marksMode} marks.`;

  const difficultyMap: Record<GenerationRequest['difficulty'], string> = {
    undergraduate: 'Undergraduate Core University End-Semester Exam level (clear theory, derivations, comparisons, and applied examples).',
    honors: 'Honors / Rigorous University End-Semester Exam level (deep analytical proofs, multi-part edge cases, quantitative reasoning, and synthesis across units).',
    applied: 'Applied & Case-Based University End-Semester Exam level (real-world scenario analysis, problem solving, design trade-offs, and worked numerical/case derivations).',
  };

  const notesInstruction = req.includeNotes
    ? 'Generate comprehensive, high-yield college revision notes grouped by unit/topic in the `notes` array, linking each unit to the question numbers that test it.'
    : 'Return an empty array [] for `notes` because the user requested only the examination paper.';

  return [
    'You are a senior university professor and chief examination paper setter.',
    'Carefully analyze ALL provided syllabus and lecture note sources (both pasted text and any attached documents/images).',
    'Generate a rigorous, authentic college End-Semester Long Answer Examination Paper strictly grounded in the provided sources.',
    '',
    'Requirements:',
    `1. Course Title hint: ${req.courseTitle.trim() ? req.courseTitle.trim() : 'Infer an accurate university course title and code from the source material.'}`,
    `2. Generate EXACTLY ${req.questionCount} comprehensive long-answer questions distributed evenly across the units/topics found in the sources.`,
    `3. Marks distribution: ${marksInstruction}`,
    `4. Academic rigor: ${difficultyMap[req.difficulty]}`,
    `5. Study notes: ${notesInstruction}`,
    '6. Each long answer question should mirror real university end-semester papers: clear stem, structured sub-parts (a), (b), (c) where appropriate, and deep academic expectations.',
    '7. Every question MUST include a granular `markingScheme` array (3 to 5 criteria) whose individual `marks` values sum EXACTLY to `totalMarks`.',
    '8. Every question MUST include a complete, full-credit model answer in `answerSections` that thoroughly answers every sub-part and satisfies every marking scheme criterion, including equations, worked steps, or clean plain-text ASCII tables/diagrams in `formulaOrDiagram` whenever helpful.',
    '9. Keep all math, diagrams, and prose crisp plain text (no raw HTML).',
    '',
    '--- SOURCE MATERIAL ---',
    req.sourceText.trim() || '(Primary source material provided in attached files below.)',
  ].join('\n');
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateExamFromSources(req: GenerationRequest): Promise<ExamPaper> {
  const ai = createClient();

  const parts: Part[] = [{ text: buildPrompt(req) }];

  for (const file of req.files) {
    if (file.textContent && file.textContent.trim().length > 0) {
      parts.push({
        text: `\n--- ATTACHED TEXT FILE: ${file.name} ---\n${file.textContent.slice(0, 60000)}`,
      });
    } else if (file.base64Data) {
      parts.push({
        inlineData: {
          mimeType: file.mimeType || 'application/pdf',
          data: file.base64Data,
        },
      });
    }
  }

  let lastError: unknown;
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction:
            'You are an expert university examiner who writes rigorous college end-semester long answer examination papers, exact mark-by-mark marking schemes, model solutions, and high-yield revision notes grounded strictly in the provided course sources.',
          responseMimeType: 'application/json',
          responseSchema: EXAM_RESPONSE_SCHEMA,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        throw new Error('The model returned an empty response. Please try again.');
      }

      const parsed = JSON.parse(rawText);
      const sourcePreview = req.sourceText.trim()
        ? req.sourceText.trim().slice(0, 240)
        : req.files.map((f) => f.name).join(', ');

      return normalizeExamPaper(parsed, {
        courseTitle: req.courseTitle,
        difficulty: req.difficulty,
        sourceExcerpt: sourcePreview,
      });
    } catch (error: unknown) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const isRetryable =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('ETIMEDOUT') ||
        msg.includes('fetch failed');

      if (!isRetryable || attempt === maxAttempts) {
        break;
      }
      await sleep(750 * attempt);
    }
  }

  const rawMessage = lastError instanceof Error ? lastError.message : 'Unknown generation error';
  if (rawMessage.includes('403') || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
    throw new Error(
      'Unable to authenticate with the Gemini API. Please check your API key in Settings > Secrets.'
    );
  }
  if (rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    throw new Error(
      'Gemini API rate limit reached. Please wait a moment and try again, or select a billing-enabled API key in Settings > Secrets.'
    );
  }
  throw new Error(`Exam generation failed: ${rawMessage}`);
}
