import { readFileSync } from "node:fs";
import path from "node:path";

interface Incoming {
  messages?: { role: "user" | "assistant"; content: string }[];
  explainLikeBeginner?: boolean;
}

function configured() {
  if (process.env.OPENAI_API_KEY) {
    return {
      key: process.env.OPENAI_API_KEY,
      base: process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1",
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    };
  }
  if (process.env.XAI_API_KEY) {
    return {
      key: process.env.XAI_API_KEY,
      base: process.env.XAI_BASE_URL ?? "https://api.x.ai/v1",
      model: process.env.XAI_MODEL ?? "grok-3",
    };
  }
  return null;
}

export async function GET() {
  return Response.json({ configured: Boolean(process.env.OPENAI_API_KEY || process.env.XAI_API_KEY) });
}

export async function POST(request: Request) {
  const settings = configured();
  if (!settings) {
    return Response.json(
      { configured: false, message: "The tutor is not configured. Set OPENAI_API_KEY, or XAI_API_KEY, on the server." },
      { status: 503 },
    );
  }

  const body = (await request.json()) as Incoming;
  const messages = (body.messages ?? [])
    .filter((message) => message && (message.role === "user" || message.role === "assistant") && typeof message.content === "string")
    .slice(-12)
    .map((message) => ({ role: message.role, content: message.content.slice(0, 4000) }));

  if (messages.length === 0 || messages[messages.length - 1]?.role !== "user") {
    return Response.json({ configured: true, message: "Send a question first." }, { status: 400 });
  }

  const promptPath = path.join(process.cwd(), "content/tutor/system-prompt.txt");
  let system = readFileSync(promptPath, "utf8");
  if (body.explainLikeBeginner) {
    system += "\n\nThe learner pressed Explain Like I'm a Beginner. Use a very simple story, short sentences, and one AED example. Keep the required opening sentence.";
  }

  const response = await fetch(`${settings.base}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${settings.key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: settings.model,
      temperature: 0.3,
      messages: [{ role: "system", content: system }, ...messages],
    }),
  });

  if (!response.ok) {
    return Response.json(
      { configured: true, message: "The tutor service rejected the request. Check the API key and model. No answer was invented." },
      { status: 502 },
    );
  }

  const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const answer = payload.choices?.[0]?.message?.content?.trim();
  if (!answer) {
    return Response.json({ configured: true, message: "The tutor returned an empty answer." }, { status: 502 });
  }
  return Response.json({ configured: true, answer });
}
