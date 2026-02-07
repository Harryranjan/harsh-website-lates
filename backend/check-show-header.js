const mysql = require("mysql2/promise");

async function checkShowHeaderValue() {
  const connection = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "harsh_ranjan_website",
  });

  try {
    const [rows] = await connection.execute(
      "SELECT id, title, slug, show_header, hide_title, template FROM pages WHERE id = 21",
    );

    console.log("\n📊 Spine Page Show Header Status:");
    console.log(JSON.stringify(rows[0], null, 2));
  } finally {
    await connection.end();
  }
}

checkShowHeaderValue().catch(console.error);
