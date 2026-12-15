export function dataConfigured(): boolean {
  return Boolean(process.env.ACADEMY_DATA_URL && process.env.ACADEMY_SERVICE_SECRET);
}

export async function rpc<T>(op: string, args: Record<string, unknown> = {}): Promise<T | null> {
  const url = process.env.ACADEMY_DATA_URL;
  const secret = process.env.ACADEMY_SERVICE_SECRET;
  if (!url || !secret) return null;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ op, ...args }),
    cache: "no-store",
  });
  if (!response.ok) return null;
  return (await response.json()) as T;
}
