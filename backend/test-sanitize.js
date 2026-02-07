const fs = require("fs");
const path = require("path");

// Load the sanitization functions
const {
  isFullHTMLDocument,
  sanitizeFullHTML,
} = require("./middleware/sanitize");

// Read the test HTML file
const html = fs.readFileSync(
  path.join(__dirname, "..", "spine-back-pain-fixed.html"),
  "utf8",
);

console.log("📄 Original HTML length:", html.length);
console.log("📄 Starts with:", html.substring(0, 50));
console.log("✅ Is Full HTML Document:", isFullHTMLDocument(html));

// Test sanitization
const sanitized = sanitizeFullHTML(html);

console.log("\n📝 Sanitized HTML length:", sanitized.length);
console.log("📝 Starts with:", sanitized.substring(0, 50));

// Check for classes
const classMatches = sanitized.match(/class="[^"]+"/g);
console.log(
  "\n🔍 Found",
  classMatches ? classMatches.length : 0,
  "class attributes",
);
if (classMatches) {
  console.log("Examples:", classMatches.slice(0, 10));
}

// Check for ampersand escaping
const ampCount = (sanitized.match(/&amp;/g) || []).length;
console.log("\n⚠️  Found", ampCount, "&amp; entities");

if (ampCount > 5) {
  console.log("🚨 WARNING: Multiple HTML encoding detected!");
  const sample = sanitized.match(/<title>.*?<\/title>/);
  if (sample) {
    console.log("Title tag:", sample[0]);
  }
}
