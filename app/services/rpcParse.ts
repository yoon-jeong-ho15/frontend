// Shape checks for JSON returned by Supabase RPCs. Each service makes its own parser so
// a malformed payload is reported with that service's message and the failing field.
export function rpcParser(label: string) {
  const fail = (detail: string): never => {
    throw new Error(`${label} 데이터 형식이 올바르지 않습니다: ${detail}`);
  };
  const isMissing = (input: unknown) => input === null || input === undefined;

  function object(input: unknown, at: string): Record<string, unknown> {
    if (!input || typeof input !== "object" || Array.isArray(input)) fail(at);
    return input as Record<string, unknown>;
  }
  function list(input: unknown, at: string): unknown[] {
    if (!Array.isArray(input)) fail(at);
    return input as unknown[];
  }
  function num(input: unknown, at: string): number {
    if ((typeof input !== "number" && typeof input !== "string") || input === "" || !Number.isFinite(Number(input))) fail(at);
    return Number(input);
  }
  const maybeNum = (input: unknown, at: string) => (isMissing(input) ? null : num(input, at));
  /** A YYYYMMDD date string. */
  function date(input: unknown, at: string): string {
    if (typeof input !== "string" || !/^\d{8}$/.test(input)) fail(at);
    return input as string;
  }
  const maybeDate = (input: unknown, at: string) => (isMissing(input) ? null : date(input, at));
  function text(input: unknown, at: string): string {
    if (typeof input !== "string") fail(at);
    return (input as string).trim();
  }
  const maybeText = (input: unknown, at: string) => (isMissing(input) ? null : text(input, at));

  return { fail, object, list, num, maybeNum, date, maybeDate, text, maybeText };
}
