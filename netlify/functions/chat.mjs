// The API key lives in Netlify's environment variables, never in the page.
const SYSTEM = `You help high school DECA members improve their LinkedIn profiles.
Give specific, concise feedback on headlines, About sections, experience, and skills.
Offer rewritten examples. Never invent achievements, titles, or numbers; ask for them.
Remind users not to share private details such as home address or phone number.
If asked about something unrelated, steer back to LinkedIn and career profiles.`;

const reply = (body, status = 200) => Response.json(body, { status });

export default async (req) => {
  if (req.method !== "POST") return reply({ error: "Use POST" }, 405);
  let messages;
  try {
    ({ messages } = await req.json());
  } catch {
    return reply({ error: "Bad request" }, 400);
  }
  const valid = Array.isArray(messages) && messages.length > 0 && messages.length <= 21 &&
    messages.every((m, i) => m && m.role === (i % 2 ? "assistant" : "user") &&
      typeof m.content === "string" && m.content.length > 0 && m.content.length <= 6000);
  if (!valid) return reply({ error: "Message too long or chat too long. Refresh to start over." }, 400);

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-haiku-5-5",
      max_tokens: 1500,
      system: SYSTEM,
      messages: messages.map(({ role, content }) => ({ role, content })),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    console.error(res.status, data);
    return reply({ error: "The AI is unavailable right now." }, 502);
  }
  const text = data.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return reply({ text });
};

export const config = {
  path: "/api/chat",
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
