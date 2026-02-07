const mysql = require("mysql2/promise");

async function checkTrackingScripts() {
  const connection = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "harsh_ranjan_website",
  });

  try {
    const [rows] = await connection.execute(
      "SELECT id, title, slug, LENGTH(head_scripts) as head_length, LENGTH(body_scripts) as body_length, head_scripts, body_scripts FROM pages WHERE id = 21",
    );

    console.log("\n📊 Spine Page Tracking Scripts Status:");
    console.log("ID:", rows[0].id);
    console.log("Title:", rows[0].title);
    console.log("Slug:", rows[0].slug);
    console.log("Head Scripts Length:", rows[0].head_length);
    console.log("Body Scripts Length:", rows[0].body_length);
    console.log("\n📄 Head Scripts:");
    console.log(rows[0].head_scripts || "(empty)");
    console.log("\n📄 Body Scripts:");
    console.log(rows[0].body_scripts || "(empty)");
  } finally {
    await connection.end();
  }
}

checkTrackingScripts().catch(console.error);
