export interface RedactionResult {
  sanitizedPrompt: string;
  wasRedacted: boolean;
  redactionNotes: string[];
}

const REDACTION_RULES: Array<{
  label: string;
  regex: RegExp;
  replacement: string;
}> = [
  {
    label: "API Key",
    regex:
      /\b(?:AIza[0-9A-Za-z\-_]{20,}|sk-[0-9A-Za-z\-_]{16,}|(?:ghp|gho|ghu|ghs|ghr)_[0-9A-Za-z]{20,}|xox[baprs]-[0-9A-Za-z\-]{10,}|AKIA[0-9A-Z]{16})\b/g,
    replacement: "[REDACTED_API_KEY]",
  },
  {
    label: "Credit Card",
    // Matches 16-digit card numbers (4x4 groups) or 15-digit Amex numbers; never matches 12-digit Aadhaar.
    regex:
      /\b(?:(?:4[0-9]{3}|5[1-5][0-9]{2}|6(?:011|5[0-9]{2})|[0-9]{4})(?:[\s-]?[0-9]{4}){3}|3[47][0-9]{2}[\s-]?[0-9]{6}[\s-]?[0-9]{5})\b/g,
    replacement: "[REDACTED_CREDIT_CARD]",
  },
  {
    label: "Indian Aadhaar",
    regex: /\b(?:[2-9]\d{3}[\s-]\d{4}[\s-]\d{4}|[2-9]\d{11})\b/g,
    replacement: "[REDACTED_AADHAAR]",
  },
  {
    label: "Indian PAN",
    regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,
    replacement: "[REDACTED_PAN]",
  },
  {
    label: "Email Address",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    replacement: "[REDACTED_EMAIL]",
  },
  {
    label: "Phone Number",
    regex:
      /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}\b|\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g,
    replacement: "[REDACTED_PHONE]",
  },
];

export function redactSensitiveText(input: string): RedactionResult {
  let sanitized = input;
  const redactionNotes: string[] = [];

  for (const rule of REDACTION_RULES) {
    let count = 0;
    sanitized = sanitized.replace(rule.regex, () => {
      count += 1;
      return rule.replacement;
    });
    if (count > 0) {
      redactionNotes.push(`Redacted ${rule.label} (${count})`);
    }
  }

  return {
    sanitizedPrompt: sanitized,
    wasRedacted: redactionNotes.length > 0,
    redactionNotes,
  };
}
