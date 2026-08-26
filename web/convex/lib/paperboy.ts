type PaperboySendInput = {
  from: string;
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  idempotencyKey: string;
};

export type PaperboyConfig = {
  url: string;
  apiKey: string;
};

export function paperboyConfig(): PaperboyConfig | null {
  const url = process.env.PAPERBOY_URL?.replace(/\/+$/, "");
  const apiKey = process.env.PAPERBOY_API_KEY;
  if (!url || !apiKey) return null;
  return { url, apiKey };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
): Promise<Response> {
  const delays = [100, 500, 1000];
  let lastError: unknown;
  for (let i = 0; i <= delays.length; i++) {
    try {
      const response = await fetch(url, init);
      if (response.status === 429 || response.status >= 500) {
        if (i === delays.length) return response;
        await sleep(delays[i]!);
        continue;
      }
      return response;
    } catch (err) {
      lastError = err;
      if (i === delays.length) throw err;
      await sleep(delays[i]!);
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("Paperboy request failed.");
}

/** POST one transactional email to Paperboy. Retries connection errors, 429, and 5xx. */
export async function sendPaperboyEmail(
  config: PaperboyConfig,
  input: PaperboySendInput,
): Promise<{ id?: string }> {
  const response = await fetchWithRetry(`${config.url}/api/v1/emails`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": input.idempotencyKey,
    },
    body: JSON.stringify({
      from: input.from,
      to: input.to,
      subject: input.subject,
      ...(input.html ? { html: input.html } : {}),
      ...(input.text ? { text: input.text } : {}),
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Paperboy returned ${response.status}. ${detail}`.trim());
  }
  const payload = await response.json().catch(() => ({}));
  return { id: typeof payload.id === "string" ? payload.id : undefined };
}
