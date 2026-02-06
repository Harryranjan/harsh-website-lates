const mysql = require("mysql2/promise");

async function checkSpineContent() {
  const connection = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "harsh_ranjan_website",
  });

  try {
    const [rows] = await connection.execute(
      "SELECT id, title, slug, LENGTH(content) as content_length, LENGTH(custom_css) as css_length, SUBSTRING(content, 1, 200) as content_preview FROM pages WHERE id = 21",
    );

    console.log("\n📊 Spine Page Current Status:");
    console.log(JSON.stringify(rows[0], null, 2));

    if (rows[0].content_length === 0) {
      console.log("\n❌ PROBLEM: Content field is EMPTY!");
      console.log("Need to restore from spine-back-pain-fixed.html file");
    } else if (rows[0].content_length < 1000) {
      console.log(
        "\n⚠️ WARNING: Content is too short (" +
          rows[0].content_length +
          " chars)",
      );
    } else {
      console.log("\n✅ Content exists (" + rows[0].content_length + " chars)");
    }
  } finally {
    await connection.end();
  }
}

checkSpineContent().catch(console.error);
