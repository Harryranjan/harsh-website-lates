const mysql = require("mysql2/promise");

async function cleanContent() {
  const connection = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "harsh_ranjan_website",
  });

  try {
    const [rows] = await connection.execute(
      "SELECT content FROM pages WHERE id = 21",
    );

    if (rows.length === 0) {
      console.log("Page not found");
      return;
    }

    let content = rows[0].content;

    // Trim all trailing whitespace and newlines
    content = content.trimEnd();

    // Update the database
    await connection.execute("UPDATE pages SET content = ? WHERE id = 21", [
      content,
    ]);

    console.log("✅ Removed trailing whitespace!");
    console.log("New content length:", content.length);
    console.log("Last 100 chars:", content.substring(content.length - 100));
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await connection.end();
  }
}

cleanContent();
