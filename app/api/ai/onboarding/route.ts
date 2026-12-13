import { NextRequest, NextResponse } from "next/server";
import { generateOnboardingStarterForm } from "@/lib/gemini";
import { onboardingAiSchema } from "@/lib/schemas";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = onboardingAiSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please fill in business name, industry, and goal" },
      { status: 400 }
    );
  }

  try {
    const starterForm = await generateOnboardingStarterForm(
      parsed.data.businessName,
      parsed.data.industry,
      parsed.data.goal
    );
    return NextResponse.json({ starterForm });
  } catch (err) {
    console.error("AI onboarding failed:", err);
    return NextResponse.json(
      { error: "AI preview failed. You can still create your account and start from templates." },
      { status: 502 }
    );
  }
}
