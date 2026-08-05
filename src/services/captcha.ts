export type CaptchaPayload = {
  a?: unknown;
  b?: unknown;
  op?: unknown;
  answer?: unknown;
};

export function verifyCaptcha(captcha: CaptchaPayload | null | undefined): boolean {
  if (!captcha || typeof captcha !== "object") return false;

  const a = Number(captcha.a);
  const b = Number(captcha.b);
  const answer = Number(captcha.answer);

  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(answer)) return false;
  if (a < 1 || a > 20 || b < 1 || b > 20) return false;

  if (captcha.op === "+") return answer === a + b;
  if (captcha.op === "-") return answer === a - b;
  if (captcha.op === "*") return answer === a * b;

  return false;
}
