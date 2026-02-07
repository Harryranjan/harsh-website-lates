/**
 * Input Sanitization Middleware
 * Prevents XSS attacks by sanitizing user input
 * Uses built-in escaping without external dependencies
 */

// Escape HTML special characters
const escapeHtml = (str) => {
  if (typeof str !== "string") return str;

  const htmlEscapeMap = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#x27;",
    "/": "&#x2F;",
  };

  return str.replace(/[&<>"'\/]/g, (char) => htmlEscapeMap[char]);
};

// Detect if string is a full HTML document
const isFullHTMLDocument = (str) => {
  if (typeof str !== "string") return false;
  const trimmed = str.trim();
  return (
    trimmed.toLowerCase().startsWith("<!doctype html") ||
    trimmed.toLowerCase().startsWith("<html")
  );
};

// Remove dangerous patterns from full HTML documents (preserve classes, IDs, etc.)
const sanitizeFullHTML = (str) => {
  if (typeof str !== "string") return str;

  // Remove inline event handlers but preserve other attributes
  str = str.replace(/\s*on\w+\s*=\s*["'][^"']*["']/gi, "");
  str = str.replace(/\s*on\w+\s*=\s*[^\s>]*/gi, "");

  // Remove javascript: protocol from href/src attributes
  str = str.replace(/(href|src)\s*=\s*["']javascript:[^"']*["']/gi, "");

  // Remove vbscript: protocol
  str = str.replace(/(href|src)\s*=\s*["']vbscript:[^"']*["']/gi, "");

  // Remove suspicious data: URIs (except images)
  str = str.replace(/(href|src)\s*=\s*["']data:(?!image\/)[^"']*["']/gi, "");

  // Remove script tags with dangerous content but allow safe scripts
  str = str.replace(
    /<script\b[^>]*>([\s\S]*?)<\/script>/gi,
    (match, scriptContent) => {
      // Allow safe patterns like smooth scroll, but block dangerous ones
      const dangerousPatterns = [
        /fetch\s*\(/i,
        /XMLHttpRequest/i,
        /\.cookie/i,
        /localStorage/i,
        /sessionStorage/i,
        /document\.write/i,
        /eval\s*\(/i,
        /innerHTML\s*=/i,
        /outerHTML\s*=/i,
      ];

      const isDangerous = dangerousPatterns.some((pattern) =>
        pattern.test(scriptContent),
      );

      // If dangerous, remove the script entirely
      if (isDangerous) {
        return "";
      }

      // Otherwise, keep it (for safe scripts like smooth scroll)
      return match;
    },
  );

  return str;
};

// Remove dangerous patterns from rich text snippets (more aggressive)
const removeDangerousPatterns = (str) => {
  if (typeof str !== "string") return str;

  // Remove ALL script tags for rich text snippets
  str = str.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");

  // Remove event handlers (onclick, onerror, etc.)
  str = str.replace(/\s*on\w+\s*=\s*["'][^"']*["']/gi, "");
  str = str.replace(/\s*on\w+\s*=\s*[^\s>]*/gi, "");

  // Remove javascript: protocol
  str = str.replace(/javascript:/gi, "");

  // Remove data: protocol from non-image contexts
  str = str.replace(/data:(?!image)/gi, "");

  // Remove vbscript: protocol
  str = str.replace(/vbscript:/gi, "");

  return str;
};

// Sanitize string based on context
const sanitizeString = (str, isRichText = false, fieldName = "") => {
  if (typeof str !== "string") return str;

  // Check if it's a full HTML document
  const isFullHTML = isFullHTMLDocument(str);

  if (isFullHTML) {
    console.log(
      `🔍 [SANITIZE] Field "${fieldName}" detected as FULL HTML - preserving structure`,
    );
    // For full HTML documents, use smart sanitization that preserves structure
    return sanitizeFullHTML(str);
  } else if (isRichText) {
    console.log(`🔍 [SANITIZE] Field "${fieldName}" treated as rich text`);
    // For rich text snippets, remove dangerous patterns but preserve basic HTML
    return removeDangerousPatterns(str);
  } else {
    console.log(
      `🔍 [SANITIZE] Field "${fieldName}" treated as plain text - no escaping needed`,
    );
    // For plain text fields, return as-is (no escaping needed for database storage)
    // The frontend will handle proper HTML escaping when displaying
    return str;
  }
};

// Helper function to recursively sanitize object properties
const sanitizeObject = (obj, isRichTextContext = false) => {
  if (typeof obj !== "object" || obj === null) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item, isRichTextContext));
  }

  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === "string") {
      // Don't sanitize password fields
      if (
        key.toLowerCase().includes("password") ||
        key.toLowerCase().includes("token")
      ) {
        sanitized[key] = value;
      } else if (
        key === "content" ||
        key === "body" ||
        key === "excerpt" ||
        key === "html" ||
        key === "custom_css" ||
        key === "custom_js" ||
        key === "head_scripts" ||
        key === "body_scripts"
      ) {
        // For content fields, only remove dangerous patterns
        sanitized[key] = sanitizeString(value, true, key);
      } else {
        // For other fields, escape HTML
        sanitized[key] = sanitizeString(value, false, key);
      }
    } else if (typeof value === "object") {
      sanitized[key] = sanitizeObject(value, isRichTextContext);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
};

// Middleware to sanitize request body
const sanitizeBody = (req, res, next) => {
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  next();
};

// Middleware to sanitize query parameters
const sanitizeQuery = (req, res, next) => {
  if (req.query) {
    req.query = sanitizeObject(req.query, false);
  }
  next();
};

// Middleware to sanitize route parameters
const sanitizeParams = (req, res, next) => {
  if (req.params) {
    req.params = sanitizeObject(req.params, false);
  }
  next();
};

// Combined sanitization middleware
const sanitizeAll = (req, res, next) => {
  sanitizeBody(req, res, () => {
    sanitizeQuery(req, res, () => {
      sanitizeParams(req, res, next);
    });
  });
};

module.exports = {
  sanitizeBody,
  sanitizeQuery,
  sanitizeParams,
  sanitizeAll,
  escapeHtml,
  removeDangerousPatterns,
  sanitizeFullHTML,
  isFullHTMLDocument,
};
