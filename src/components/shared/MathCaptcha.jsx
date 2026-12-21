"use client";
import { useEffect, useRef, useState } from "react";

const OPERATORS = ["+", "-", "*"];

function compute(a, op, b) {
  if (op === "+") return a + b;
  if (op === "-") return a - b;
  return a * b;
}

function generate() {
  const op = OPERATORS[Math.floor(Math.random() * OPERATORS.length)];
  let a = Math.floor(Math.random() * 9) + 2;
  let b = Math.floor(Math.random() * 9) + 2;
  if (op === "-" && b > a) [a, b] = [b, a];
  if (op === "*") {
    a = Math.floor(Math.random() * 5) + 2;
    b = Math.floor(Math.random() * 5) + 2;
  }
  return { a, b, op };
}

export default function MathCaptcha({ variant = "dark", onChange }) {
  const [challenge, setChallenge] = useState(() => generate());
  const [answer, setAnswer] = useState("");
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const valid = Number(answer) === compute(challenge.a, challenge.op, challenge.b);
  const wrong = answer !== "" && !valid;

  const push = (ch, ans) => {
    onChangeRef.current({
      ...ch,
      answer: ans,
      valid: Number(ans) === compute(ch.a, ch.op, ch.b),
    });
  };

  const regenerate = () => {
    const ch = generate();
    setChallenge(ch);
    setAnswer("");
    push(ch, "");
  };

  const dark = variant !== "light";

  const label = dark ? "text-white/70" : "text-brand-dark/70";

  const inputClass = `w-16 text-center font-brand text-base transition-colors duration-200 ${
    dark
      ? "bg-white/5 border border-white/15 px-3 py-2 text-white placeholder-white/40 focus:outline-none focus:border-brand-orange"
      : "px-0 py-3 border-0 border-b-2 bg-transparent text-brand-dark placeholder:text-brand-dark/30 outline-none focus:border-brand-dark"
  } ${wrong ? (dark ? "border-brand-red" : "border-red-600") : ""}`;

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <label className={`text-sm font-brand ${label}`}>
        What is {challenge.a} {challenge.op} {challenge.b}?
      </label>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={answer}
        onChange={(e) => {
          setAnswer(e.target.value);
          push(challenge, e.target.value);
        }}
        placeholder="?"
        aria-label="Captcha answer"
        className={inputClass}
      />
      <button
        type="button"
        onClick={regenerate}
        aria-label="Generate a new captcha"
        className={`text-sm ${label} hover:opacity-70 transition-opacity`}
      >
        ↻
      </button>
    </div>
  );
}
