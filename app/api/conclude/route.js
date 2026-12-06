import { concludePrompt } from "@/lib/prompts";
import { ICON_KEYS } from "@/lib/conclude";
import { gemini, checkPasscode, isMock } from "@/lib/server";

export const maxDuration = 60;

// Writes the headline, the four takeaway bullets and the four recommendations from the
// computed results. The client cleans the answer and falls back to rule-based text if needed.
export async function POST(req) {
  const denied = checkPasscode(req);
  if (denied) return denied;
  try {
    const { input } = await req.json();
    if (isMock()) return Response.json({ conclusion: null, mock: true });
    const { json } = await gemini({ system: concludePrompt(ICON_KEYS), prompt: JSON.stringify(input), maxOutputTokens: 6000 });
    return Response.json({ conclusion: json });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 502 });
  }
}
