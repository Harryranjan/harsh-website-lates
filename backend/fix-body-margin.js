const mysql = require("mysql2/promise");

async function fixBodyMargin() {
  const connection = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "harsh_ranjan_website",
  });

  try {
    const [rows] = await connection.execute(
      "SELECT custom_css FROM pages WHERE id = 21",
    );

    if (rows.length === 0) {
      console.log("Page not found");
      return;
    }

    let css = rows[0].custom_css;

    // Find the body section and ensure margin is 0
    if (css.includes("body {")) {
      // Add margin: 0 to body if not already there
      css = css.replace(/body\s*{([^}]*?)}/s, (match, content) => {
        if (!content.includes("margin:")) {
          return `body {${content}margin: 0;\n      }`;
        }
        return match;
      });
    }

    // Update the database
    await connection.execute("UPDATE pages SET custom_css = ? WHERE id = 21", [
      css,
    ]);

    console.log("✅ Added margin: 0 to body!");
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await connection.end();
  }
}

fixBodyMargin();
