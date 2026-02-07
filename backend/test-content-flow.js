require("dotenv").config();
const { sanitizeAll } = require("./middleware/sanitize");

// Simulate request with Rich Text content
const mockReq = {
  body: {
    title: "Spine & Back Pain Therapy",
    content: `<p>Expert Spine Care</p><h1>Spine &amp; Back Pain Therapy</h1><p>Comprehensive treatment for all types of spinal conditions and back pain</p>`,
  },
};

const mockRes = {};
const mockNext = () => {
  console.log("\n=== AFTER SANITIZATION ===\n");
  console.log("Title:", mockReq.body.title);
  console.log("\nContent:", mockReq.body.content);
  console.log(
    "\nContent matches original:",
    mockReq.body.content.includes("Spine &amp; Back"),
  );
};

console.log("=== BEFORE SANITIZATION ===\n");
console.log("Title:", mockReq.body.title);
console.log("\nContent:", mockReq.body.content);

sanitizeAll(mockReq, mockRes, mockNext);
