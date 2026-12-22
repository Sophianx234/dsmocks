/**
 * Converts any product title into a clean, URL-safe kebab-case slug.
 * Example: "Royal Cobalt Ceremonial Batakari!" -> "royal-cobalt-ceremonial-batakari"
 */
export function generateProductSlug(input: string): string {
  const normalized = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  return normalized || "handwoven-smock";
}

/**
 * Guarantees a collision-free slug against a set/list of existing slugs
 * by appending `-2`, `-3`, etc. whenever a duplicate is found.
 */
export function ensureUniqueProductSlug(
  desiredTitleOrSlug: string,
  existingSlugs: Iterable<string>,
): string {
  const base = generateProductSlug(desiredTitleOrSlug);
  const taken = new Set(
    Array.from(existingSlugs, (s) => s.trim().toLowerCase()),
  );

  if (!taken.has(base)) {
    return base;
  }

  let suffix = 2;
  while (taken.has(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}
