const mysql = require("mysql2/promise");

async function removeFooter() {
  const connection = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "harsh_ranjan_website",
  });

  try {
    // Get the current content
    const [rows] = await connection.execute(
      "SELECT content FROM pages WHERE id = 21",
    );

    if (rows.length === 0) {
      console.log("Page not found");
      return;
    }

    let content = rows[0].content;

    // Remove the footer section (commented or uncommented)
    // Pattern 1: Uncommented footer
    content = content.replace(/<footer>[\s\S]*?<\/footer>/gi, "");

    // Pattern 2: Commented footer
    content = content.replace(/<!--\s*<footer>[\s\S]*?<\/footer>\s*-->/gi, "");

    // Also remove HTML comments for footer
    content = content.replace(/<!--\s*Footer[\s\S]*?-->/gi, "");

    // Update the database
    await connection.execute("UPDATE pages SET content = ? WHERE id = 21", [
      content,
    ]);

    console.log("✅ Footer removed from database content!");
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await connection.end();
  }
}

removeFooter();
