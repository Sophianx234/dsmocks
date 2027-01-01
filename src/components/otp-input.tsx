"use client";

import { useRef } from "react";

interface OtpInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  length?: number;
  disabled?: boolean;
  hasError?: boolean;
  autoFocus?: boolean;
  ariaLabelPrefix?: string;
}

export function OtpInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  hasError = false,
  autoFocus = false,
  ariaLabelPrefix = "Verification code digit",
}: OtpInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] ?? "");

  const updateAtIndex = (index: number, nextDigit: string) => {
    const chars = Array.from({ length }, (_, idx) => value[idx] ?? "");
    chars[index] = nextDigit;
    onChange(chars.join("").replace(/\s/g, "").slice(0, length));
  };

  const handleChange = (index: number, rawValue: string) => {
    const numericOnly = rawValue.replace(/\D/g, "");
    if (!numericOnly) {
      updateAtIndex(index, "");
      return;
    }

    // Support autofill or multi-digit paste via onChange
    if (numericOnly.length > 1) {
      const nextCode = numericOnly.slice(0, length);
      onChange(nextCode);
      const focusIdx = Math.min(length - 1, nextCode.length - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const chars = Array.from({ length }, (_, idx) => value[idx] ?? "");
    chars[index] = numericOnly;
    onChange(chars.join(""));

    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === "Backspace") {
      if (digits[index]) {
        updateAtIndex(index, "");
        event.preventDefault();
      } else if (index > 0) {
        updateAtIndex(index - 1, "");
        inputRefs.current[index - 1]?.focus();
        event.preventDefault();
      }
      return;
    }

    if (event.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
      event.preventDefault();
      return;
    }

    if (event.key === "ArrowRight" && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
      event.preventDefault();
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    const focusIdx = Math.min(length - 1, pasted.length - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  return (
    <div
      role="group"
      aria-label={`${length}-digit verification code`}
      className="grid grid-cols-6 gap-2 sm:gap-2.5"
    >
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          autoFocus={autoFocus && idx === 0}
          maxLength={length}
          disabled={disabled}
          value={digit}
          aria-label={`${ariaLabelPrefix} ${idx + 1}`}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => handleChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          className={`h-12 w-full rounded-[3px] border bg-surface text-center font-mono text-[26px] leading-none font-extrabold text-[#141820] transition-[border-color,box-shadow] duration-150 focus:ring-1 focus:outline-none disabled:opacity-55 sm:h-13 sm:text-[30px] ${
            hasError
              ? "border-[#d9383a] focus:border-[#d9383a] focus:ring-[#d9383a]"
              : digit
                ? "border-primary/70 focus:border-primary focus:ring-primary"
                : "border-[#d6dce6] focus:border-primary focus:ring-primary"
          }`}
        />
      ))}
    </div>
  );
}
