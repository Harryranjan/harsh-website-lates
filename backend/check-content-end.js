const mysql = require("mysql2/promise");

async function checkContent() {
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

    const content = rows[0].content;

    // Get the last 2000 characters to see what's at the end
    const endContent = content.substring(content.length - 2000);

    console.log("=== LAST 2000 CHARACTERS OF CONTENT ===");
    console.log(endContent);
    console.log("\n=== CONTENT LENGTH ===");
    console.log(content.length);

    // Check for body/html closing tags
    console.log("\n=== CLOSING TAGS ===");
    console.log("Has </body>:", content.includes("</body>"));
    console.log("Has </html>:", content.includes("</html>"));

    // Check for footer
    console.log("\n=== FOOTER CHECK ===");
    console.log("Has <footer>:", content.includes("<footer>"));
    console.log("Has footer comment:", content.includes("<!-- Footer"));
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await connection.end();
  }
}

checkContent();
