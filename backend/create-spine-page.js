const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");

async function createSpinePage() {
  const connection = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "paintherapy_db",
  });

  try {
    // Read the HTML file
    const htmlContent = fs.readFileSync(
      path.join(__dirname, "..", "spine-back-pain-fixed.html"),
      "utf8",
    );

    // Check if page already exists
    const [existing] = await connection.execute(
      "SELECT id FROM pages WHERE slug = ?",
      ["spine-back-pain-therapy"],
    );

    if (existing.length > 0) {
      // Update existing page
      await connection.execute(
        `UPDATE pages SET 
          title = ?,
          content = ?,
          template = ?,
          status = ?,
          show_in_menu = ?,
          updated_at = NOW()
        WHERE slug = ?`,
        [
          "Spine & Back Pain Therapy",
          htmlContent,
          "blank",
          "published",
          1,
          "spine-back-pain-therapy",
        ],
      );
      console.log("✅ Updated existing spine page (ID:", existing[0].id, ")");
    } else {
      // Create new page
      const [result] = await connection.execute(
        `INSERT INTO pages (
          title, slug, content, template, status, show_in_menu, 
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [
          "Spine & Back Pain Therapy",
          "spine-back-pain-therapy",
          htmlContent,
          "blank",
          "published",
          1,
        ],
      );
      console.log("✅ Created new spine page (ID:", result.insertId, ")");
    }

    // Verify
    const [pages] = await connection.execute(
      `SELECT id, title, slug, template, 
        CHAR_LENGTH(content) as content_len,
        SUBSTRING(content, 1, 50) as content_start,
        status
      FROM pages WHERE slug = ?`,
      ["spine-back-pain-therapy"],
    );

    console.log("\n📄 Page Details:");
    console.log(pages[0]);
    console.log("\n✨ Visit: http://localhost:5173/spine-back-pain-therapy");
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    await connection.end();
  }
}

createSpinePage();
