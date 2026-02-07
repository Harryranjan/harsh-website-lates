const mysql = require("mysql2/promise");

async function fixFonts() {
  const connection = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "harsh_ranjan_website",
  });

  try {
    const fontLink = `<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700;800&family=Lora:wght@400;500;600&family=Outfit:wght@300;400;500;600&display=swap" rel="stylesheet" />`;

    await connection.execute(
      `UPDATE pages 
       SET head_scripts = ?
       WHERE slug = ?`,
      [fontLink, "spine-back-pain-therapy"],
    );

    console.log("✅ Added Google Fonts link to head_scripts");

    // Verify
    const [result] = await connection.execute(
      "SELECT head_scripts FROM pages WHERE slug = ?",
      ["spine-back-pain-therapy"],
    );

    console.log("\n📋 Head Scripts:", result[0].head_scripts);
    console.log(
      "\n🎨 Now visit: http://localhost:5173/spine-back-pain-therapy",
    );
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    await connection.end();
  }
}

fixFonts();
