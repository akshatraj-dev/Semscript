import { useRef, useState } from 'react';
import { AlertCircle, FileText, Loader2, Trash2, Upload } from 'lucide-react';
import type {
  DifficultyLevel,
  GenerationRequest,
  MarksMode,
  UploadedSourceFile,
} from '../types/exam';
import { SAMPLE_SOURCE_PRESETS } from '../data/samplePapers';
import { validateGenerationInput, validateSourceFile } from '../utils/examLogic';

interface SourceStudioViewProps {
  isGenerating: boolean;
  apiError: string | null;
  onGenerate: (request: GenerationRequest) => Promise<void>;
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error(`Unable to read "${file.name}".`));
    reader.readAsText(file);
  });
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error(`Unable to read "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function SourceStudioView({
  isGenerating,
  apiError,
  onGenerate,
}: SourceStudioViewProps) {
  const [courseTitle, setCourseTitle] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [files, setFiles] = useState<UploadedSourceFile[]>([]);
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [marksMode, setMarksMode] = useState<MarksMode>('15');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('undergraduate');
  const [includeNotes, setIncludeNotes] = useState<boolean>(true);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setLocalError(null);

    const added: UploadedSourceFile[] = [];
    for (const file of Array.from(fileList)) {
      const check = validateSourceFile({
        name: file.name,
        mimeType: file.type,
        size: file.size,
      });
      if (!check.valid) {
        setLocalError(check.error ?? 'Unsupported source file.');
        continue;
      }

      const lower = file.name.toLowerCase();
      const isPlainText =
        file.type.startsWith('text/') || lower.endsWith('.txt') || lower.endsWith('.md');

      try {
        if (isPlainText) {
          const textContent = await readFileAsText(file);
          added.push({
            id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            mimeType: file.type || 'text/plain',
            size: file.size,
            textContent,
          });
        } else {
          const base64Data = await readFileAsBase64(file);
          added.push({
            id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            mimeType: file.type || (lower.endsWith('.pdf') ? 'application/pdf' : 'image/png'),
            size: file.size,
            base64Data,
          });
        }
      } catch (err) {
        setLocalError(err instanceof Error ? err.message : 'Failed to attach file.');
      }
    }

    if (added.length > 0) {
      setFiles((prev) => [...prev, ...added].slice(0, 5));
    }
  };

  const handleRemoveFile = (fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const handleLoadSample = (presetId: string) => {
    const preset = SAMPLE_SOURCE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setLocalError(null);
    setCourseTitle(preset.courseTitle);
    setSourceText(preset.sourceText);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const request: GenerationRequest = {
      courseTitle: courseTitle.trim(),
      sourceText,
      files,
      questionCount,
      marksMode,
      difficulty,
      includeNotes,
    };

    const validation = validateGenerationInput(request);
    if (!validation.valid) {
      setLocalError(validation.error ?? 'Please check your input sources.');
      return;
    }

    await onGenerate(request);
  };

  const displayedError = localError || apiError;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-7 sm:px-10 sm:py-8 border-b border-slate-200">
          <p className="text-xs font-medium text-slate-500">
            Source Material &amp; Paper Blueprint
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Generate End-Semester Exam &amp; Study Notes
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-[72ch]">
            Paste your course syllabus or lecture notes—or attach PDF, text, or slide images—to generate possible revision notes and long-answer university examination questions with mark-by-mark marking schemes and hidden model answers.
          </p>
        </div>

        {/* Balanced Two-Column Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Left Column (7 cols): Source Text, File Attachments & Sample Presets */}
          <div className="lg:col-span-7 p-6 sm:p-8 space-y-6">
            {/* Quick-Load Sample Sources */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">
                  Quick-Load Sample Sources
                </span>
                {sourceText.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSourceText('');
                      setCourseTitle('');
                      setLocalError(null);
                    }}
                    className="text-xs font-medium text-slate-500 hover:text-slate-900 underline underline-offset-2"
                  >
                    Clear text
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_SOURCE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleLoadSample(preset.id)}
                    aria-label={`Load Sample: ${preset.label}`}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-900 border border-slate-200 hover:border-indigo-200 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Source Textarea */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="source-notes-input"
                  className="text-sm font-semibold text-slate-900"
                >
                  Paste Syllabus or Lecture Notes
                </label>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {sourceText.trim().length.toLocaleString()} chars
                </span>
              </div>
              <textarea
                id="source-notes-input"
                name="sourceText"
                rows={11}
                value={sourceText}
                onChange={(e) => {
                  setSourceText(e.target.value);
                  if (localError) setLocalError(null);
                }}
                placeholder="Paste your course units, syllabus bullet points, lecture notes, or reading excerpts here..."
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-700/20 resize-y"
              />
            </div>

            {/* File Attachment Dropzone */}
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-slate-900">
                  Attach Source Files (Optional)
                </span>
                <span className="text-xs text-slate-500">
                  PDF, TXT, MD, PNG, JPG · up to 5 files (10 MB each)
                </span>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  void processFiles(e.dataTransfer.files);
                }}
                className={`border border-dashed rounded-lg p-5 text-center transition-colors ${
                  isDragging
                    ? 'border-indigo-600 bg-indigo-50/60'
                    : 'border-slate-300 bg-slate-50/60 hover:border-slate-400'
                }`}
              >
                <input
                  ref={fileInputRef}
                  id="source-file-upload"
                  type="file"
                  multiple
                  accept=".pdf,.txt,.md,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => {
                    void processFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
                <Upload className="w-5 h-5 text-slate-500 mx-auto mb-2" aria-hidden="true" />
                <p className="text-sm text-slate-700">
                  Drag and drop syllabus PDFs or handwritten note photos, or{' '}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="font-semibold text-indigo-900 hover:text-indigo-700 underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 rounded-sm"
                  >
                    browse files
                  </button>
                </p>
              </div>

              {files.length > 0 && (
                <ul className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
                  {files.map((file) => (
                    <li
                      key={file.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-indigo-800 shrink-0" aria-hidden="true" />
                        <span className="font-medium text-slate-800 truncate">
                          {file.name}
                        </span>
                        <span className="text-xs font-mono text-slate-500 shrink-0 tabular-nums">
                          {formatBytes(file.size)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(file.id)}
                        aria-label={`Remove attached file ${file.name}`}
                        className="p-1.5 text-slate-400 hover:text-red-700 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Right Column (5 cols): Exam Paper Blueprint Settings & Generate CTA */}
          <div className="lg:col-span-5 p-6 sm:p-8 bg-slate-50/40 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Examination Blueprint
              </h2>

              {/* Course Title */}
              <div className="space-y-1.5">
                <label
                  htmlFor="course-title-input"
                  className="block text-sm font-medium text-slate-800"
                >
                  Subject / Course Title <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  id="course-title-input"
                  type="text"
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder="e.g., CS301: Operating Systems"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-700/20"
                />
              </div>

              {/* Number of Long Answer Questions */}
              <div className="space-y-2">
                <span className="block text-sm font-medium text-slate-800">
                  Number of Long Answer Questions
                </span>
                <div
                  role="group"
                  aria-label="Number of Long Answer Questions"
                  className="grid grid-cols-3 gap-2"
                >
                  {[3, 5, 8].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setQuestionCount(count)}
                      aria-pressed={questionCount === count}
                      className={`py-2 px-3 text-sm font-mono font-medium rounded-lg border transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 ${
                        questionCount === count
                          ? 'bg-indigo-900 text-white border-indigo-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                      }`}
                    >
                      {count} Qs
                    </button>
                  ))}
                </div>
              </div>

              {/* Marks per Question */}
              <div className="space-y-2">
                <label
                  htmlFor="marks-mode-select"
                  className="block text-sm font-medium text-slate-800"
                >
                  Marks per Question
                </label>
                <select
                  id="marks-mode-select"
                  value={marksMode}
                  onChange={(e) => setMarksMode(e.target.value as MarksMode)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-700/20"
                >
                  <option value="15">15 Marks each (Standard End-Sem)</option>
                  <option value="10">10 Marks each (Concise Long Answer)</option>
                  <option value="20">20 Marks each (Extended Essay / Derivation)</option>
                  <option value="mixed">Mixed 10 &amp; 15 Marks</option>
                </select>
              </div>

              {/* Academic Rigor */}
              <div className="space-y-2">
                <label
                  htmlFor="difficulty-select"
                  className="block text-sm font-medium text-slate-800"
                >
                  University Rigor &amp; Style
                </label>
                <select
                  id="difficulty-select"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-700/20"
                >
                  <option value="undergraduate">Undergraduate Core End-Semester</option>
                  <option value="honors">Honors / Deep Analytical &amp; Proofs</option>
                  <option value="applied">Applied / Case-Based &amp; Numerical</option>
                </select>
              </div>

              {/* Include Notes Toggle */}
              <div className="pt-1">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeNotes}
                    onChange={(e) => setIncludeNotes(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-900 focus:ring-indigo-700"
                  />
                  <span className="text-sm text-slate-700 leading-snug">
                    <span className="font-medium text-slate-900 block">
                      Generate Possible Revision Notes
                    </span>
                    <span className="text-xs text-slate-500">
                      Synthesizes unit-by-unit definitions, formulas, and high-yield takeaways linked to each exam question.
                    </span>
                  </span>
                </label>
              </div>
            </div>

            {/* Validation / API Error & Submit CTA */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              {displayedError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
                  <span>{displayedError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isGenerating}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-indigo-900 hover:bg-indigo-800 active:bg-indigo-950 disabled:opacity-65 disabled:cursor-not-allowed rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-700"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Drafting Exam Paper &amp; Marking Scheme...</span>
                  </>
                ) : (
                  <span>Generate Exam Paper</span>
                )}
              </button>

              <p className="text-xs text-slate-500 leading-relaxed">
                Every generated question includes an aligned mark-by-mark marking scheme and complete model answer concealed behind its &ldquo;Show Answer&rdquo; button.
              </p>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
