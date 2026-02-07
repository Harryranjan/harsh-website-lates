const mysql = require("mysql2/promise");

async function fixHeroHeight() {
  const connection = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "harsh_ranjan_website",
  });

  try {
    // Get the current custom_css
    const [rows] = await connection.execute(
      "SELECT custom_css FROM pages WHERE id = 21",
    );

    if (rows.length === 0) {
      console.log("Page not found");
      return;
    }

    let css = rows[0].custom_css;

    // Replace all vh units with px
    css = css.replace(/min-height:\s*70vh/g, "min-height: 600px");
    css = css.replace(/min-height:\s*60vh/g, "min-height: 500px");

    // Update the database
    await connection.execute("UPDATE pages SET custom_css = ? WHERE id = 21", [
      css,
    ]);

    console.log("✅ Hero height fixed! Changed from 70vh to 600px");
    console.log("✅ Mobile hero changed from 60vh to 500px");
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await connection.end();
  }
}

fixHeroHeight();
