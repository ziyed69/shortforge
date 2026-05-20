export type AIMode = "free" | "mistral" | "openai";

export async function generateText(
  system: string,
  user: string,
  maxTokens = 1200
): Promise<{ text: string; mode: AIMode }> {
  if (process.env.MISTRAL_API_KEY?.trim()) {
    try {
      const text = await callApi(
        "https://api.mistral.ai/v1/chat/completions",
        process.env.MISTRAL_API_KEY.trim(),
        process.env.MISTRAL_MODEL?.trim() || "mistral-small-latest",
        system,
        user,
        maxTokens
      );
      return { text, mode: "mistral" };
    } catch {
      /* fallback */
    }
  }

  if (process.env.OPENAI_API_KEY?.trim()) {
    try {
      const text = await callApi(
        "https://api.openai.com/v1/chat/completions",
        process.env.OPENAI_API_KEY.trim(),
        process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
        system,
        user,
        maxTokens
      );
      return { text, mode: "openai" };
    } catch {
      /* fallback */
    }
  }

  return { text: "", mode: "free" };
}

async function callApi(
  url: string,
  key: string,
  model: string,
  system: string,
  user: string,
  maxTokens: number
): Promise<string> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  const data = (await res.json()) as {
    error?: { message?: string };
    choices?: { message?: { content?: string } }[];
  };

  if (!res.ok) throw new Error(data.error?.message ?? "Erreur API");
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("Réponse vide");
  return content;
}
