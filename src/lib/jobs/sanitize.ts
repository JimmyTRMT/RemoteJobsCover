import sanitizeHtml from "sanitize-html";

/**
 * Job descriptions come from third parties: strip everything except basic
 * formatting. No scripts, styles, iframes, event handlers or images.
 */
export function sanitizeDescription(html: string): string {
  // Cut first: sanitizing a huge string is the expensive part.
  const input = (html ?? "").slice(0, 200_000);
  return sanitizeHtml(input, {
    allowedTags: [
      "p", "br", "ul", "ol", "li", "strong", "b", "em", "i", "u",
      "h2", "h3", "h4", "blockquote", "code", "pre", "a", "hr",
    ],
    // rel/target are only ever set by the transform below (input values are overwritten).
    allowedAttributes: { a: ["href", "rel", "target"] },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      h1: "h2",
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer nofollow ugc", target: "_blank" }),
    },
    // keep rel/target added by the transform
    allowedSchemesAppliedToAttributes: ["href"],
    disallowedTagsMode: "discard",
  });
}

export function stripHtml(html: string): string {
  return sanitizeHtml(html ?? "", { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, " ")
    .trim();
}

/** Returns the URL only if it is an absolute http(s) URL, else null. */
export function safeUrl(u: unknown): string | null {
  if (typeof u !== "string") return null;
  try {
    const url = new URL(u.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
