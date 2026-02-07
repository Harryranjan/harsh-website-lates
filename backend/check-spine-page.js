const mysql = require("mysql2/promise");

async function checkSpinePage() {
  const connection = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "harsh_ranjan_website",
  });

  try {
    // Find pages with 'spine' in the name
    const [pages] = await connection.execute(
      `SELECT id, title, slug, template, status,
        CHAR_LENGTH(content) as content_len,
        CHAR_LENGTH(custom_css) as css_len,
        CHAR_LENGTH(custom_js) as js_len,
        SUBSTRING(content, 1, 100) as content_start
      FROM pages 
      WHERE title LIKE '%spine%' OR slug LIKE '%spine%'`,
    );

    console.log('📄 Pages with "spine" in name:\n');
    pages.forEach((page) => {
      console.log("─────────────────────────────────────");
      console.log("ID:", page.id);
      console.log("Title:", page.title);
      console.log("Slug:", page.slug);
      console.log("Template:", page.template);
      console.log("Status:", page.status);
      console.log("Content Length:", page.content_len, "chars");
      console.log("CSS Length:", page.css_len, "chars");
      console.log("JS Length:", page.js_len, "chars");
      console.log(
        "Content Start:",
        page.content_start.substring(0, 60) + "...",
      );
      console.log("");
    });

    if (pages.length > 0) {
      const page = pages[0];
      console.log("\n✨ Frontend URL: http://localhost:5173/" + page.slug);
      console.log(
        "🔧 Admin Edit URL: http://localhost:5173/admin/pages/" + page.id,
      );

      // Check if it's full HTML
      const [fullContent] = await connection.execute(
        "SELECT content FROM pages WHERE id = ?",
        [page.id],
      );

      const isFullHTML =
        fullContent[0].content.trim().toLowerCase().startsWith("<!doctype") ||
        fullContent[0].content.trim().toLowerCase().startsWith("<html");

      console.log("\n📋 Page Analysis:");
      console.log("Is Full HTML Document:", isFullHTML ? "✅ YES" : "❌ NO");
      console.log(
        "Template Setting:",
        page.template === "blank"
          ? "✅ blank (correct for full HTML)"
          : "⚠️  " + page.template,
      );
      console.log(
        "Custom CSS exists:",
        page.css_len > 0 ? "✅ YES (" + page.css_len + " chars)" : "❌ NO",
      );
      console.log(
        "Custom JS exists:",
        page.js_len > 0 ? "✅ YES (" + page.js_len + " chars)" : "❌ NO",
      );
    }
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    await connection.end();
  }
}

checkSpinePage();
