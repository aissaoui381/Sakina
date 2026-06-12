/** Convert Western digits in a string to Eastern Arabic numerals (٠١٢٣٤٥٦٧٨٩). */

const EASTERN: Record<string, string> = {
  '0': '٠', '1': '١', '2': '٢', '3': '٣', '4': '٤',
  '5': '٥', '6': '٦', '7': '٧', '8': '٨', '9': '٩',
};

export function toArabicDigits(input: string): string {
  return input.replace(/[0-9]/g, (d) => EASTERN[d] ?? d);
}

/**
 * Normalize any Arabic-Indic (٠١٢٣ U+0660–0669) or Extended/Persian
 * (۰۱۲۳ U+06F0–06F9) digits to standard Western ASCII digits (0-9).
 * Locale-formatted dates (ar-DZ etc.) often arrive with Eastern digits.
 */
export function toWesternDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}
