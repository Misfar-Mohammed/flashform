"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { type FormKind, type FormMode, type Question, validateSubmissionAnswers } from "@/lib/schemas";

interface FormRendererProps {
  token?: string;
  title: string;
  description: string;
  businessName: string;
  questions: Question[];
  kind?: FormKind;
  mode?: FormMode;
  logoUrl?: string | null;
  accentColor?: string | null;
  previewOnly?: boolean;
}

export function FormRenderer({
  token,
  title,
  description,
  businessName,
  questions,
  kind = "form",
  mode = "classic",
  logoUrl = null,
  accentColor = null,
  previewOnly = false,
}: FormRendererProps) {
  const router = useRouter();
  const submissionKeyRef = useRef<string>(
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : "00000000-0000-4000-8000-000000000000"
  );

  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [stepIndex, setStepIndex] = useState(0);
  const [followUpPrompt, setFollowUpPrompt] = useState<string | null>(null);
  const [followUpAnswer, setFollowUpAnswer] = useState("");
  const [inFollowUpStep, setInFollowUpStep] = useState(false);
  const [checkingFollowUp, setCheckingFollowUp] = useState(false);
  const followUpAskedRef = useRef(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorFieldId, setErrorFieldId] = useState<string | null>(null);

  const [autofillOpen, setAutofillOpen] = useState(false);
  const [autofillMsg, setAutofillMsg] = useState("");
  const [autofilling, setAutofilling] = useState(false);
  const [autofillNotice, setAutofillNotice] = useState<string | null>(null);
  const [autofillError, setAutofillError] = useState<string | null>(null);
  const [autofillChat, setAutofillChat] = useState<
    Array<{ role: "ai" | "user"; text: string }>
  >([]);

  const [selectedLanguage, setSelectedLanguage] = useState("Original");
  const [translatingForm, setTranslatingForm] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [translatedForm, setTranslatedForm] = useState<{
    title: string;
    description: string;
    questions: Record<string, { label: string; options?: string[] }>;
    chat_greeting: string;
  } | null>(null);

  async function handleLanguageChange(lang: string) {
    setSelectedLanguage(lang);
    setTranslateError(null);
    if (lang === "Original" || previewOnly || !token) {
      setTranslatedForm(null);
      return;
    }

    setTranslatingForm(true);
    try {
      const res = await fetch(`/api/public/${encodeURIComponent(token)}/translate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetLanguage: lang }),
      });
      const data = (await res.json()) as {
        translated?: {
          title: string;
          description: string;
          questions: Array<{ id: string; label: string; options?: string[] }>;
          chat_greeting: string;
        };
        error?: string;
      };
      if (!res.ok || !data.translated) {
        setTranslateError(data.error ?? "Could not translate form.");
        return;
      }
      const qMap: Record<string, { label: string; options?: string[] }> = {};
      for (const item of data.translated.questions) {
        qMap[item.id] = { label: item.label, options: item.options };
      }
      setTranslatedForm({
        title: data.translated.title,
        description: data.translated.description,
        questions: qMap,
        chat_greeting: data.translated.chat_greeting,
      });
      if (autofillOpen) {
        setAutofillChat([{ role: "ai", text: data.translated.chat_greeting }]);
      }
    } catch {
      setTranslateError("Network error while translating form.");
    } finally {
      setTranslatingForm(false);
    }
  }

  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [transcribingId, setTranscribingId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [activeRecorder, setActiveRecorder] = useState<MediaRecorder | null>(null);

  async function toggleVoiceRecord(q: Question) {
    if (previewOnly || !token) return;
    setVoiceError(null);

    if (recordingId === q.id && activeRecorder) {
      activeRecorder.stop();
      setActiveRecorder(null);
      setRecordingId(null);
      return;
    }

    if (recordingId || transcribingId) return;

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setVoiceError("Voice recording is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, {
          type: recorder.mimeType || "audio/webm",
        });
        if (blob.size === 0) return;
        if (blob.size > 2 * 1024 * 1024) {
          setVoiceError("Recording too long (max 2 MB). Please keep it shorter.");
          return;
        }

        setTranscribingId(q.id);
        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const str = typeof reader.result === "string" ? reader.result : "";
              const idx = str.indexOf(",");
              resolve(idx >= 0 ? str.slice(idx + 1) : str);
            };
            reader.onerror = () => reject(new Error("Read failed"));
            reader.readAsDataURL(blob);
          });

          const res = await fetch(`/api/public/${encodeURIComponent(token)}/transcribe`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType: blob.type || "audio/webm",
              questionLabel: q.label,
            }),
          });
          const data = (await res.json()) as { transcript?: string; error?: string };
          if (!res.ok || data.transcript === undefined) {
            setVoiceError(data.error ?? "Voice transcription failed.");
            return;
          }
          const existing = typeof answers[q.id] === "string" ? (answers[q.id] as string).trim() : "";
          const combined = existing ? `${existing} ${data.transcript}` : data.transcript;
          setFieldValue(q.id, combined);
        } catch {
          setVoiceError("Could not transcribe recording. Please type your answer.");
        } finally {
          setTranscribingId(null);
        }
      };

      setActiveRecorder(recorder);
      recorder.start();
      setRecordingId(q.id);
    } catch {
      setVoiceError("Microphone access denied or unavailable.");
    }
  }

  const safeAccent =
    accentColor && /^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : "#4f46e5";

  function setFieldValue(questionId: string, value: unknown) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    if (errorFieldId === questionId) {
      setError(null);
      setErrorFieldId(null);
    }
  }

  function toggleMultiChoice(questionId: string, option: string) {
    const current = Array.isArray(answers[questionId]) ? (answers[questionId] as string[]) : [];
    const exists = current.includes(option);
    const next = exists ? current.filter((item) => item !== option) : [...current, option];
    setFieldValue(questionId, next);
  }

  function openAutofillChat() {
    setAutofillOpen((prev) => {
      const next = !prev;
      if (next && autofillChat.length === 0) {
        if (translatedForm?.chat_greeting) {
          setAutofillChat([{ role: "ai", text: translatedForm.chat_greeting }]);
        } else {
          const firstUnanswered =
            questions.find((q) => {
              const v = answers[q.id];
              return (
                v === undefined ||
                v === null ||
                v === "" ||
                (Array.isArray(v) && v.length === 0)
              );
            }) ?? questions[0];
          const optionsHint =
            firstUnanswered?.options && firstUnanswered.options.length > 0
              ? ` (Options: ${firstUnanswered.options.join(", ")})`
              : "";
          setAutofillChat([
            {
              role: "ai",
              text: firstUnanswered
                ? `Hi! I'll ask you one question at a time to fill this form. Question 1: ${firstUnanswered.label}${optionsHint}`
                : "Hi! Tell me your details and I will fill the form for you.",
            },
          ]);
        }
      }
      return next;
    });
  }

  async function handleAutofill() {
    const msg = autofillMsg.trim();
    if (previewOnly || !token || autofilling || !msg) return;
    setAutofillError(null);
    setAutofillNotice(null);
    setAutofillChat((prev) => [...prev, { role: "user", text: msg }]);
    setAutofillMsg("");
    setAutofilling(true);

    try {
      const res = await fetch(`/api/public/${encodeURIComponent(token)}/autofill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          currentAnswers: answers,
          ...(selectedLanguage !== "Original" ? { preferredLanguage: selectedLanguage } : {}),
        }),
      });
      const data = (await res.json()) as {
        answers?: Record<string, string | string[] | number>;
        assistantReply?: string;
        error?: string;
      };
      if (!res.ok || !data.answers) {
        setAutofillError(data.error ?? "Could not auto-fill from message.");
        return;
      }
      const filledCount = Object.keys(data.answers).length;
      if (filledCount > 0) {
        setAnswers((prev) => ({ ...prev, ...data.answers }));
        setError(null);
        setErrorFieldId(null);
        setAutofillNotice(
          `AI filled ${filledCount} field${filledCount === 1 ? "" : "s"} — please review before submitting.`
        );
      }
      if (data.assistantReply) {
        setAutofillChat((prev) => [...prev, { role: "ai", text: data.assistantReply! }]);
      }
    } catch {
      setAutofillError("Network error while auto-filling.");
    } finally {
      setAutofilling(false);
    }
  }

  async function maybeCheckFollowUp(candidateQuestions: Question[]): Promise<boolean> {
    if (previewOnly || !token || followUpAskedRef.current) return false;

    const textQuestions = candidateQuestions.filter(
      (q) =>
        (q.type === "long_text" || q.type === "short_text") &&
        typeof answers[q.id] === "string" &&
        (answers[q.id] as string).trim().length > 0 &&
        (answers[q.id] as string).trim().length <= 120
    );

    const target = textQuestions[textQuestions.length - 1];
    if (!target) return false;

    followUpAskedRef.current = true;
    setCheckingFollowUp(true);
    try {
      const res = await fetch(`/api/public/${encodeURIComponent(token)}/follow-up`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: target.id,
          answer: (answers[target.id] as string).trim(),
        }),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as { needs_follow_up?: boolean; question?: string | null };
      if (data.needs_follow_up && data.question) {
        setFollowUpPrompt(data.question);
        setInFollowUpStep(true);
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setCheckingFollowUp(false);
    }
  }

  async function submitFinal(finalAnswers: Record<string, unknown>) {
    if (previewOnly || !token || submitting) return;

    const validation = validateSubmissionAnswers(questions, finalAnswers);
    if (!validation.ok) {
      setError(validation.message);
      setErrorFieldId(validation.fieldId);
      return;
    }

    const payloadAnswers: Record<string, unknown> = { ...validation.answers };
    if (followUpPrompt && followUpAnswer.trim()) {
      payloadAnswers._follow_up_question = followUpPrompt;
      payloadAnswers._follow_up_answer = followUpAnswer.trim();
    }

    setError(null);
    setErrorFieldId(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/public/${encodeURIComponent(token)}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionKey: submissionKeyRef.current,
          answers: payloadAnswers,
        }),
      });

      if (res.status === 410) {
        router.push(`/f/${encodeURIComponent(token)}/closed`);
        return;
      }

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not submit your response. Please try again.");
        setSubmitting(false);
        return;
      }

      router.push(`/f/${encodeURIComponent(token)}/done`);
    } catch {
      setError("Network error while submitting. Please check your connection and try again.");
      setSubmitting(false);
    }
  }

  async function handleSubmitClassic(e: React.FormEvent) {
    e.preventDefault();
    if (previewOnly || !token || submitting || checkingFollowUp) return;

    const validation = validateSubmissionAnswers(questions, answers);
    if (!validation.ok) {
      setError(validation.message);
      setErrorFieldId(validation.fieldId);
      return;
    }
    setError(null);
    setErrorFieldId(null);

    if (!inFollowUpStep && !followUpAskedRef.current) {
      const asked = await maybeCheckFollowUp(questions);
      if (asked) return;
    }

    await submitFinal(answers);
  }

  async function handleChatNext() {
    if (previewOnly) {
      if (stepIndex < questions.length - 1) setStepIndex((i) => i + 1);
      return;
    }

    const currentQ = questions[stepIndex];
    if (!currentQ) return;

    const stepValidation = validateSubmissionAnswers([currentQ], answers);
    if (!stepValidation.ok) {
      setError(stepValidation.message);
      setErrorFieldId(stepValidation.fieldId);
      return;
    }
    setError(null);
    setErrorFieldId(null);

    const isLast = stepIndex >= questions.length - 1;
    if (!isLast) {
      setStepIndex((i) => i + 1);
      return;
    }

    if (!followUpAskedRef.current) {
      const asked = await maybeCheckFollowUp(questions);
      if (asked) return;
    }

    await submitFinal(answers);
  }

  function renderQuestion(q: Question) {
    const hasFieldError = errorFieldId === q.id;
    const inputBase = `mt-2 w-full rounded-xl border bg-white px-3.5 py-2.5 text-base text-slate-900 shadow-xs outline-none transition focus:ring-2 min-h-[44px] ${
      hasFieldError
        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
        : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20"
    }`;

    const displayLabel = translatedForm?.questions[q.id]?.label ?? q.label;
    const displayOptions = translatedForm?.questions[q.id]?.options;
    const canRecordVoice =
      !previewOnly && (q.type === "short_text" || q.type === "long_text");

    return (
      <div key={q.id}>
        <div className="flex items-center justify-between gap-2">
          <label className="block text-sm font-medium text-slate-900">
            {displayLabel}
            {q.required && <span className="ml-1 text-rose-600">*</span>}
          </label>
          {canRecordVoice && (
            <button
              type="button"
              disabled={Boolean(transcribingId) || (Boolean(recordingId) && recordingId !== q.id)}
              onClick={() => toggleVoiceRecord(q)}
              className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                recordingId === q.id
                  ? "border-rose-300 bg-rose-50 text-rose-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              } disabled:opacity-50`}
            >
              {recordingId === q.id
                ? "Stop recording"
                : transcribingId === q.id
                  ? "Transcribing (AI)..."
                  : "Voice answer"}
            </button>
          )}
        </div>
        {canRecordVoice && voiceError && (
          <p className="mt-1 text-xs text-rose-600" role="alert">
            {voiceError}
          </p>
        )}

        {q.type === "short_text" && (
          <input
            type="text"
            value={typeof answers[q.id] === "string" ? (answers[q.id] as string) : ""}
            onChange={(e) => setFieldValue(q.id, e.target.value)}
            disabled={previewOnly}
            className={inputBase}
            placeholder="Type your answer"
          />
        )}

        {q.type === "email" && (
          <input
            type="email"
            value={typeof answers[q.id] === "string" ? (answers[q.id] as string) : ""}
            onChange={(e) => setFieldValue(q.id, e.target.value)}
            disabled={previewOnly}
            className={inputBase}
            placeholder="name@example.com"
          />
        )}

        {q.type === "phone" && (
          <input
            type="tel"
            value={typeof answers[q.id] === "string" ? (answers[q.id] as string) : ""}
            onChange={(e) => setFieldValue(q.id, e.target.value)}
            disabled={previewOnly}
            className={inputBase}
            placeholder="+62 812..."
          />
        )}

        {q.type === "number" && (
          <input
            type="number"
            value={
              typeof answers[q.id] === "number" || typeof answers[q.id] === "string"
                ? String(answers[q.id])
                : ""
            }
            onChange={(e) => setFieldValue(q.id, e.target.value)}
            disabled={previewOnly}
            className={inputBase}
            placeholder="0"
          />
        )}

        {q.type === "date" && (
          <input
            type="date"
            value={typeof answers[q.id] === "string" ? (answers[q.id] as string) : ""}
            onChange={(e) => setFieldValue(q.id, e.target.value)}
            disabled={previewOnly}
            className={inputBase}
          />
        )}

        {q.type === "long_text" && (
          <textarea
            rows={4}
            value={typeof answers[q.id] === "string" ? (answers[q.id] as string) : ""}
            onChange={(e) => setFieldValue(q.id, e.target.value)}
            disabled={previewOnly}
            className={inputBase}
            placeholder="Write your details here"
          />
        )}

        {q.type === "single_choice" && (
          <div className="mt-2 space-y-2">
            {(q.options ?? []).map((opt, idx) => {
              const selected = answers[q.id] === opt;
              const optLabel = displayOptions?.[idx] ?? opt;
              return (
                <label
                  key={opt}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                    selected
                      ? "border-indigo-500 bg-indigo-50/70 text-indigo-950"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name={`q_${q.id}`}
                    checked={selected}
                    onChange={() => setFieldValue(q.id, opt)}
                    disabled={previewOnly}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  <span>{optLabel}</span>
                </label>
              );
            })}
          </div>
        )}

        {q.type === "multi_choice" && (
          <div className="mt-2 space-y-2">
            {(q.options ?? []).map((opt, idx) => {
              const current = Array.isArray(answers[q.id]) ? (answers[q.id] as string[]) : [];
              const selected = current.includes(opt);
              const optLabel = displayOptions?.[idx] ?? opt;
              return (
                <label
                  key={opt}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                    selected
                      ? "border-indigo-500 bg-indigo-50/70 text-indigo-950"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleMultiChoice(q.id, opt)}
                    disabled={previewOnly}
                    className="h-4 w-4 rounded accent-indigo-600"
                  />
                  <span>{optLabel}</span>
                </label>
              );
            })}
          </div>
        )}

        {q.type === "rating" && (
          <div className="mt-2 flex gap-2" role="radiogroup" aria-label={q.label}>
            {[1, 2, 3, 4, 5].map((star) => {
              const currentRating = typeof answers[q.id] === "number" ? (answers[q.id] as number) : 0;
              const active = star <= currentRating;
              return (
                <button
                  key={star}
                  type="button"
                  disabled={previewOnly}
                  onClick={() => setFieldValue(q.id, star)}
                  aria-label={`${star} star${star === 1 ? "" : "s"}`}
                  aria-checked={currentRating === star}
                  role="radio"
                  className={`flex h-12 w-12 items-center justify-center rounded-xl border text-xl transition ${
                    active
                      ? "border-amber-300 bg-amber-50 text-amber-500"
                      : "border-slate-200 bg-white text-slate-300 hover:border-slate-300 hover:text-slate-400"
                  }`}
                >
                  ★
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const totalSteps = questions.length + (inFollowUpStep ? 1 : 0);
  const currentStepNumber = inFollowUpStep ? totalSteps : Math.min(stepIndex + 1, questions.length);
  const progressPercent =
    totalSteps > 0 ? Math.round((currentStepNumber / totalSteps) * 100) : 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      <div className="border-b border-slate-100 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            {logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={`${businessName} logo`}
                className="h-9 w-9 rounded-lg border border-slate-100 object-cover"
              />
            )}
            <p
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: safeAccent }}
            >
              {businessName}
            </p>
          </div>
          {!previewOnly && token && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="form-lang" className="text-xs text-slate-500">
                Language:
              </label>
              <select
                id="form-lang"
                disabled={translatingForm}
                value={selectedLanguage}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
              >
                <option value="Original">Original</option>
                <option value="Indonesian">Bahasa Indonesia</option>
                <option value="Malay">Bahasa Melayu</option>
                <option value="Spanish">Español</option>
                <option value="French">Français</option>
                <option value="Arabic">العربية</option>
                <option value="Chinese">中文</option>
                <option value="Japanese">日本語</option>
                <option value="Tamil">தமிழ்</option>
                <option value="Hindi">हिन्दी</option>
              </select>
            </div>
          )}
        </div>
        {translatingForm && (
          <p className="mt-2 text-xs font-medium text-indigo-600">Translating form with AI...</p>
        )}
        {translateError && (
          <p className="mt-2 text-xs text-rose-600" role="alert">
            {translateError}
          </p>
        )}
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          {translatedForm?.title || title || "Untitled Form"}
        </h1>
        {(translatedForm?.description || description) && (
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
            {translatedForm?.description ?? description}
          </p>
        )}
      </div>

      {!previewOnly && kind === "form" && questions.length > 0 && (
        <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-indigo-800">Fill faster with AI</p>
              <p className="text-xs text-slate-600">
                Chat with AI in any language and it will fill the form fields as you reply.
              </p>
            </div>
            <button
              type="button"
              onClick={openAutofillChat}
              className="shrink-0 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
            >
              {autofillOpen ? "Hide" : "Chat to fill"}
            </button>
          </div>

          {autofillOpen && (
            <div className="mt-3 space-y-2.5">
              <div className="max-h-52 space-y-2 overflow-y-auto rounded-xl border border-indigo-100 bg-white p-3">
                {autofillChat.map((m, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                      m.role === "ai"
                        ? "bg-indigo-50 text-slate-800"
                        : "ml-6 bg-slate-100 text-slate-900"
                    }`}
                  >
                    <span className="mr-1.5 font-semibold text-indigo-700">
                      {m.role === "ai" ? "AI:" : "You:"}
                    </span>
                    {m.text}
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={1000}
                  value={autofillMsg}
                  onChange={(e) => setAutofillMsg(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAutofill();
                    }
                  }}
                  placeholder="Reply here..."
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={autofilling || !autofillMsg.trim()}
                  onClick={handleAutofill}
                  style={{ backgroundColor: safeAccent }}
                  className="shrink-0 rounded-xl px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
                  {autofilling ? "Filling..." : "Send"}
                </button>
              </div>
              {autofillError && (
                <p className="text-xs text-rose-600" role="alert">
                  {autofillError}
                </p>
              )}
            </div>
          )}

          {autofillNotice && (
            <p className="mt-2 text-xs font-medium text-indigo-800">{autofillNotice}</p>
          )}
        </div>
      )}

      {questions.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">No questions added yet.</p>
      ) : mode === "chat" ? (
        <div className="mt-6 space-y-6">
          {/* Progress bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-slate-500">
              <span>
                Question {currentStepNumber} of {totalSteps}
              </span>
              <span>{progressPercent}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${progressPercent}%`, backgroundColor: safeAccent }}
              />
            </div>
          </div>

          {inFollowUpStep && followUpPrompt ? (
            <div className="space-y-2 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                  AI quick follow-up (optional)
                </span>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setFollowUpAnswer("");
                    setInFollowUpStep(false);
                    submitFinal(answers);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Skip
                </button>
              </div>
              <label className="block text-sm font-medium text-slate-900">
                {followUpPrompt}
              </label>
              <textarea
                rows={3}
                value={followUpAnswer}
                onChange={(e) => setFollowUpAnswer(e.target.value)}
                placeholder="Add any quick details (optional)"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          ) : (
            questions[stepIndex] && renderQuestion(questions[stepIndex])
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          {!previewOnly && (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={stepIndex === 0 && !inFollowUpStep}
                onClick={() => {
                  setError(null);
                  if (inFollowUpStep) {
                    setInFollowUpStep(false);
                  } else {
                    setStepIndex((i) => Math.max(0, i - 1));
                  }
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Back
              </button>

              {inFollowUpStep ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitFinal(answers)}
                  style={{ backgroundColor: safeAccent }}
                  className="min-h-[48px] flex-1 rounded-xl px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Submit"}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting || checkingFollowUp}
                  onClick={handleChatNext}
                  style={{ backgroundColor: safeAccent }}
                  className="min-h-[48px] flex-1 rounded-xl px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                >
                  {checkingFollowUp
                    ? "Checking..."
                    : submitting
                      ? "Submitting..."
                      : stepIndex >= questions.length - 1
                        ? "Submit"
                        : "Next"}
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmitClassic} noValidate className="mt-6 space-y-6">
          {questions.map((q) => renderQuestion(q))}

          {inFollowUpStep && followUpPrompt && (
            <div className="space-y-2 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                  AI quick follow-up (optional)
                </span>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setFollowUpAnswer("");
                    setInFollowUpStep(false);
                    submitFinal(answers);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Skip
                </button>
              </div>
              <label className="block text-sm font-medium text-slate-900">
                {followUpPrompt}
              </label>
              <textarea
                rows={3}
                value={followUpAnswer}
                onChange={(e) => setFollowUpAnswer(e.target.value)}
                placeholder="Add any quick details (optional)"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          {!previewOnly && (
            <button
              type="submit"
              disabled={submitting || checkingFollowUp}
              style={{ backgroundColor: safeAccent }}
              className="min-h-[48px] w-full rounded-xl px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
            >
              {checkingFollowUp
                ? "Checking..."
                : submitting
                  ? "Submitting..."
                  : inFollowUpStep
                    ? "Confirm & Submit"
                    : "Submit"}
            </button>
          )}
        </form>
      )}
    </div>
  );
}
