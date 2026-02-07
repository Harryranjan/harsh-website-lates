const mysql = require("mysql2/promise");

async function addShowHeaderColumn() {
  const connection = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "harsh_ranjan_website",
  });

  try {
    // Check if column already exists
    const [columns] = await connection.execute(
      "SHOW COLUMNS FROM pages LIKE 'show_header'",
    );

    if (columns.length > 0) {
      console.log("✅ Column show_header already exists");
      return;
    }

    // Add the column
    await connection.execute(`
      ALTER TABLE pages 
      ADD COLUMN show_header BOOLEAN DEFAULT TRUE AFTER hide_title
    `);

    console.log("✅ Added show_header column to pages table");
    console.log("📝 Default value: TRUE (header will show by default)");
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    await connection.end();
  }
}

addShowHeaderColumn().catch(console.error);
