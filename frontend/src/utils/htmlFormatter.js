/**
 * Format HTML with proper indentation
 * Makes minified HTML readable
 */
export function formatHTML(html) {
  if (!html || typeof html !== "string") return html;

  let formatted = "";
  let indent = 0;
  const tab = "  "; // 2 spaces

  // Split by tags
  const tokens = html.split(/(<\/?[^>]+>)/g).filter((token) => token.trim());

  tokens.forEach((token) => {
    // Check if it's a tag
    if (token.match(/^<\//)) {
      // Closing tag
      indent = Math.max(0, indent - 1);
      formatted += tab.repeat(indent) + token + "\n";
    } else if (token.match(/^<[^\/][^>]*>$/)) {
      // Opening tag
      formatted += tab.repeat(indent) + token + "\n";
      // Don't indent for self-closing or inline tags
      if (
        !token.match(/\/>$/) &&
        !token.match(/<(br|img|input|hr|meta|link)\b/i)
      ) {
        indent++;
      }
    } else {
      // Text content
      const trimmed = token.trim();
      if (trimmed) {
        formatted += tab.repeat(indent) + trimmed + "\n";
      }
    }
  });

  return formatted.trim();
}

/**
 * Advanced HTML formatter with better formatting
 */
export function beautifyHTML(html) {
  if (!html || typeof html !== "string") return html;

  // Remove extra whitespace
  let formatted = html.replace(/>\s+</g, "><").trim();

  let result = "";
  let indent = 0;
  const tab = "  ";

  // Self-closing tags and inline elements
  const inlineTags = [
    "a",
    "span",
    "strong",
    "em",
    "b",
    "i",
    "u",
    "code",
    "small",
    "sub",
    "sup",
  ];
  const selfClosing = [
    "br",
    "hr",
    "img",
    "input",
    "meta",
    "link",
    "area",
    "base",
    "col",
    "embed",
    "param",
    "source",
    "track",
  ];

  // Split into tags and text
  const regex = /(<\/?[\w\s="/.':;#-\/]+>)/gi;
  const parts = formatted.split(regex).filter((part) => part);

  parts.forEach((part, index) => {
    const trimmedPart = part.trim();

    if (!trimmedPart) return;

    // Check if it's a closing tag
    if (trimmedPart.match(/^<\//)) {
      const tagName = trimmedPart.match(/<\/(\w+)>/)?.[1];

      // Decrease indent before closing tag
      if (!inlineTags.includes(tagName)) {
        indent = Math.max(0, indent - 1);
      }

      // Check if previous line is opening tag (same element)
      const lines = result.trim().split("\n");
      const lastLine = lines[lines.length - 1]?.trim();
      const openingTag = `<${tagName}`;

      if (lastLine?.startsWith(openingTag) && !lastLine.includes("</")) {
        // Same line for empty elements
        result = result.trim() + trimmedPart + "\n";
      } else {
        result += tab.repeat(indent) + trimmedPart + "\n";
      }
    }
    // Check if it's an opening tag
    else if (trimmedPart.match(/^</)) {
      const tagName = trimmedPart.match(/<(\w+)/)?.[1];
      const isSelfClosing =
        trimmedPart.endsWith("/>") || selfClosing.includes(tagName);

      result += tab.repeat(indent) + trimmedPart + "\n";

      // Increase indent after opening tag
      if (!isSelfClosing && !inlineTags.includes(tagName)) {
        indent++;
      }
    }
    // Text content
    else {
      result += tab.repeat(indent) + trimmedPart + "\n";
    }
  });

  return result.trim();
}

/**
 * Minify HTML (remove formatting)
 */
export function minifyHTML(html) {
  if (!html || typeof html !== "string") return html;

  return html
    .replace(/\n/g, "")
    .replace(/[\t ]+</g, "<")
    .replace(/>[\t ]+</g, "><")
    .replace(/[\t ]+/g, " ")
    .trim();
}
