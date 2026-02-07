const mysql = require("mysql2/promise");

async function checkCSS() {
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

    const css = rows[0].custom_css;

    // Check for all vh/vw units
    const vhMatches = css.match(/min-height:\s*\d+vh/g);
    const vwMatches = css.match(/\d+vw/g);

    console.log("=== Viewport units found in CSS ===");
    console.log("VH units:", vhMatches || "None");
    console.log("VW units:", vwMatches || "None");

    // Check hero section specifically
    const heroMatch = css.match(/\.hero\s*{[^}]*}/s);
    if (heroMatch) {
      console.log("\n=== Hero section CSS ===");
      console.log(heroMatch[0]);
    }
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await connection.end();
  }
}

checkCSS();
