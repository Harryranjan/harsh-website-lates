const mysql = require("mysql2/promise");
const fs = require("fs").promises;
const path = require("path");

async function fixSpineHTML() {
  const connection = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "harsh_ranjan_website",
  });

  try {
    // Read the full HTML file
    const htmlPath = path.join(__dirname, "..", "spine-back-pain-fixed.html");
    const fullHTML = await fs.readFile(htmlPath, "utf-8");

    // Extract everything between <body> and </body> tags (including the tags' content)
    const bodyMatch = fullHTML.match(/<body>([\s\S]*?)<\/body>/);

    if (!bodyMatch) {
      console.log("❌ Could not find body content");
      return;
    }

    const bodyContent = bodyMatch[1].trim();

    console.log(
      "📄 Extracted body content length:",
      bodyContent.length,
      "characters",
    );
    console.log("📝 First 200 chars:", bodyContent.substring(0, 200));

    // Update the database with the complete body HTML
    await connection.execute("UPDATE pages SET content = ? WHERE id = 21", [
      bodyContent,
    ]);

    console.log("✅ Updated spine page with complete HTML structure");

    // Verify
    const [rows] = await connection.execute(
      "SELECT id, title, slug, LENGTH(content) as content_length, LENGTH(custom_css) as css_length FROM pages WHERE id = 21",
    );

    console.log("📊 Updated page:", rows[0]);
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    await connection.end();
  }
}

fixSpineHTML();
