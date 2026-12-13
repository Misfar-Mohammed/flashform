import { z } from "zod";

export const QUESTION_TYPES = [
  "short_text",
  "long_text",
  "single_choice",
  "multi_choice",
  "number",
  "date",
  "email",
  "phone",
  "rating",
] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

export const questionSchema = z
  .object({
    id: z.string().trim().min(1).max(64),
    type: z.enum(QUESTION_TYPES),
    label: z.string().trim().min(1, "Question label is required").max(200),
    required: z.boolean(),
    options: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
  })
  .superRefine((q, ctx) => {
    const isChoice = q.type === "single_choice" || q.type === "multi_choice";
    if (isChoice && (!q.options || q.options.length < 1)) {
      ctx.addIssue({
        code: "custom",
        message: "Choice questions must include at least one option",
        path: ["options"],
      });
    }
  });

export type Question = z.infer<typeof questionSchema>;

export const formKindSchema = z.enum(["form", "review"]);
export type FormKind = z.infer<typeof formKindSchema>;

export const formModeSchema = z.enum(["classic", "chat"]);
export type FormMode = z.infer<typeof formModeSchema>;

export const formStatusSchema = z.enum(["draft", "published", "closed"]);
export type FormStatus = z.infer<typeof formStatusSchema>;

export const createFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  description: z.string().trim().max(1000).default(""),
  kind: formKindSchema.default("form"),
  mode: formModeSchema.default("classic"),
  questions: z.array(questionSchema).max(30).default([]),
  expires_at: z.string().datetime({ offset: true }).nullable().optional(),
  max_responses: z.number().int().positive().max(100000).nullable().optional(),
});

export const updateFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160).optional(),
  description: z.string().trim().max(1000).optional(),
  kind: formKindSchema.optional(),
  mode: formModeSchema.optional(),
  questions: z.array(questionSchema).max(30).optional(),
  status: formStatusSchema.optional(),
  expires_at: z.string().datetime({ offset: true }).nullable().optional(),
  max_responses: z.number().int().positive().max(100000).nullable().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email").max(200).optional(),
  password: z.string().min(1, "Password is required").max(200),
});

const logoUrlField = z
  .string()
  .trim()
  .max(250000, "Uploaded logo is too large (max ~150 KB)")
  .nullable()
  .optional()
  .refine(
    (val) =>
      !val ||
      val.startsWith("https://") ||
      val.startsWith("http://") ||
      /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(val),
    "Logo must be an image upload or an http(s) URL"
  );

export const signupSchema = z.object({
  businessName: z.string().trim().min(1, "Business name is required").max(120),
  email: z.string().trim().email("Enter a valid email address").max(200),
  password: z.string().min(6, "Password must be at least 6 characters").max(200),
  industry: z.string().trim().min(1, "Please select an industry").max(80),
  goal: z.string().trim().min(5, "Tell us briefly why you are creating forms").max(600),
  logo_url: logoUrlField,
  accent_color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Accent colour must be a 6-digit hex code")
    .nullable()
    .optional(),
});

export const onboardingAiSchema = z.object({
  businessName: z.string().trim().min(1, "Business name is required").max(120),
  industry: z.string().trim().min(1, "Industry is required").max(80),
  goal: z.string().trim().min(5, "Describe what you want to collect").max(600),
});

export const settingsSchema = z.object({
  name: z.string().trim().min(1, "Business name is required").max(120),
  industry: z.string().trim().max(80).nullable().optional(),
  goal: z.string().trim().max(600).nullable().optional(),
  google_review_url: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .refine(
      (val) => !val || val.startsWith("https://"),
      "Google review URL must start with https://"
    ),
  logo_url: logoUrlField,
  accent_color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Accent colour must be a 6-digit hex code")
    .nullable()
    .optional(),
});

export const generateFormInputSchema = z.object({
  prompt: z.string().trim().min(3, "Describe the form you need").max(600),
});

export const aiGeneratedFormSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(1000),
  kind: formKindSchema,
  questions: z
    .array(
      z.object({
        type: z.enum(QUESTION_TYPES),
        label: z.string().trim().min(1).max(200),
        required: z.boolean(),
        options: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
      })
    )
    .min(3)
    .max(10),
});

export const aiAnalyzeResponseSchema = z.object({
  language: z.string().trim().min(1).max(60),
  translation: z.record(z.string(), z.string()),
  sentiment: z.enum(["positive", "neutral", "negative"]),
  urgent: z.boolean(),
  urgent_reason: z.string().trim().max(300).nullable(),
});

export const aiInsightsSchema = z.object({
  summary: z.string().trim().min(1).max(2000),
  themes: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        count: z.number().int().min(0),
      })
    )
    .max(15),
  complaints: z.array(z.string().trim().min(1).max(300)).max(15),
  actions: z.array(z.string().trim().min(1).max(300)).max(15),
});

export const aiFollowUpSchema = z.object({
  needs_follow_up: z.boolean(),
  question: z.string().trim().max(240).nullable(),
});

export const aiReplyDraftSchema = z.object({
  reply: z.string().trim().min(1).max(1500),
});

export const askResponsesInputSchema = z.object({
  question: z.string().trim().min(2, "Enter a question to ask").max(400),
});

export const aiAskResponsesSchema = z.object({
  answer: z.string().trim().min(1).max(2000),
  found_in_data: z.boolean(),
});

export const improveFormInputSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(1000).default(""),
  kind: formKindSchema.default("form"),
  questions: z.array(questionSchema).max(30),
});

export const aiImproveFormSchema = z.object({
  suggestions: z
    .array(
      z.object({
        action: z.enum(["add", "edit"]),
        target_question_id: z.string().nullable(),
        reason: z.string().trim().min(1).max(240),
        question: z.object({
          type: z.enum(QUESTION_TYPES),
          label: z.string().trim().min(1).max(200),
          required: z.boolean(),
          options: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
        }),
      })
    )
    .max(3),
});

export const transcribeInputSchema = z.object({
  audioBase64: z.string().min(10).max(2_800_000, "Audio recording is too large (max ~2 MB)"),
  mimeType: z.string().trim().min(3).max(80),
  questionLabel: z.string().trim().max(200).optional(),
});

export const aiTranscribeSchema = z.object({
  transcript: z.string().trim().max(4000),
});

export const photoToFormInputSchema = z.object({
  imageBase64: z.string().min(20).max(4_200_000, "Image is too large (max ~3 MB)"),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp"]),
});

export const aiActionListSchema = z.object({
  tasks: z
    .array(
      z.object({
        task: z.string().trim().min(1).max(240),
        priority: z.enum(["high", "normal"]),
        due: z.string().trim().max(80).nullable(),
      })
    )
    .max(20),
});

export const rewriteToneInputSchema = z.object({
  tone: z.enum(["friendly", "formal"]),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(1000).default(""),
  questions: z
    .array(
      z.object({
        id: z.string().min(1).max(64),
        label: z.string().trim().min(1).max(200),
      })
    )
    .max(30),
});

export const aiRewriteToneSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(1000),
  questions: z.array(
    z.object({
      id: z.string().min(1),
      label: z.string().trim().min(1).max(200),
    })
  ),
});

export const translateFormInputSchema = z.object({
  targetLanguage: z.string().trim().min(2).max(60),
});

export const aiTranslateFormSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(1200),
  questions: z.array(
    z.object({
      id: z.string().min(1),
      label: z.string().trim().min(1).max(240),
      options: z.array(z.string().trim().min(1).max(160)).optional(),
    })
  ),
  chat_greeting: z.string().trim().min(1).max(400),
});

export const submitPayloadSchema = z.object({
  submissionKey: z.string().uuid("Invalid submission key"),
  answers: z.record(z.string(), z.unknown()),
});

export function validateSubmissionAnswers(
  questions: Question[],
  rawAnswers: Record<string, unknown>
):
  | { ok: true; answers: Record<string, string | string[] | number>; rating: number | null }
  | { ok: false; fieldId: string; message: string } {
  const cleaned: Record<string, string | string[] | number> = {};
  let rating: number | null = null;

  for (const q of questions) {
    const val = rawAnswers[q.id];

    if (q.type === "multi_choice") {
      const arr = Array.isArray(val)
        ? val.filter((v): v is string => typeof v === "string").map((v) => v.trim()).filter(Boolean)
        : [];
      if (q.required && arr.length === 0) {
        return { ok: false, fieldId: q.id, message: `Please select at least one option for "${q.label}"` };
      }
      if (q.options && arr.some((item) => !q.options!.includes(item))) {
        return { ok: false, fieldId: q.id, message: `Invalid option selected for "${q.label}"` };
      }
      if (arr.length > 0) {
        cleaned[q.id] = arr;
      }
      continue;
    }

    if (q.type === "rating") {
      const hasVal = val !== undefined && val !== null && val !== "";
      if (!hasVal) {
        if (q.required) {
          return { ok: false, fieldId: q.id, message: `Please select a rating for "${q.label}"` };
        }
        continue;
      }
      const num = typeof val === "number" ? val : Number(val);
      if (!Number.isInteger(num) || num < 1 || num > 5) {
        return { ok: false, fieldId: q.id, message: `Rating for "${q.label}" must be between 1 and 5` };
      }
      cleaned[q.id] = num;
      if (rating === null) {
        rating = num;
      }
      continue;
    }

    if (q.type === "number") {
      const str = typeof val === "number" ? String(val) : typeof val === "string" ? val.trim() : "";
      if (!str) {
        if (q.required) {
          return { ok: false, fieldId: q.id, message: `Please enter a number for "${q.label}"` };
        }
        continue;
      }
      const num = Number(str);
      if (!Number.isFinite(num)) {
        return { ok: false, fieldId: q.id, message: `"${q.label}" must be a valid number` };
      }
      cleaned[q.id] = num;
      continue;
    }

    const text = typeof val === "string" ? val.trim() : "";
    if (!text) {
      if (q.required) {
        return { ok: false, fieldId: q.id, message: `"${q.label}" is required` };
      }
      continue;
    }

    const maxLen = q.type === "long_text" ? 4000 : 300;
    if (text.length > maxLen) {
      return { ok: false, fieldId: q.id, message: `"${q.label}" must be at most ${maxLen} characters` };
    }

    if (q.type === "email" && !z.string().email().safeParse(text).success) {
      return { ok: false, fieldId: q.id, message: `Please enter a valid email for "${q.label}"` };
    }

    if (q.type === "single_choice" && q.options && !q.options.includes(text)) {
      return { ok: false, fieldId: q.id, message: `Invalid option selected for "${q.label}"` };
    }

    cleaned[q.id] = text;
  }

  const fuQ = rawAnswers._follow_up_question;
  const fuA = rawAnswers._follow_up_answer;
  if (typeof fuQ === "string" && fuQ.trim() && typeof fuA === "string" && fuA.trim()) {
    cleaned._follow_up_question = fuQ.trim().slice(0, 300);
    cleaned._follow_up_answer = fuA.trim().slice(0, 1500);
  }

  return { ok: true, answers: cleaned, rating };
}
