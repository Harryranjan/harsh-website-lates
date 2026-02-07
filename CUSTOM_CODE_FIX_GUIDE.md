# Custom Code Preservation Fix - Complete Guide

## 🎯 The Issue

When creating or editing pages with custom HTML/CSS/JS in the **PageForm editor**, the content is being **stripped of CSS classes and JavaScript** when saved/rendered. This happens when switching between editor modes or when React Quill processes the HTML.

## ✅ Current Implementation Status

Your system **ALREADY HAS** the infrastructure to handle custom code properly:

### 1. **Page Editor (PageForm.jsx)**

- ✅ Has 3 editor modes: Rich Text, Block Editor, **Custom Code**
- ✅ Custom Code mode uses `CodeEditorFullscreen` component
- ✅ Properly saves full HTML documents to database
- ✅ Auto-detects `<!DOCTYPE` to set correct editor mode on load

### 2. **Frontend Rendering (DynamicPage.jsx)**

- ✅ Detects full HTML documents with `isFullHTMLDocument()` helper
- ✅ Renders full HTML in isolated `<iframe>` for proper CSS/JS execution
- ✅ Uses `dangerouslySetInnerHTML` for partial HTML content
- ✅ Preserves all `custom_css` and `custom_js` fields

### 3. **Content Renderer (ContentRenderer.jsx)**

- ✅ Uses `dangerouslySetInnerHTML` to render HTML without sanitization
- ✅ Preserves all Tailwind CSS classes and inline styles
- ✅ Supports shortcodes alongside raw HTML

## 🔍 Root Cause Analysis

The problem occurs when:

### **Scenario 1: Using Rich Text Editor**

- User pastes/edits HTML in Rich Text mode
- React Quill **strips out** classes it doesn't recognize
- Only basic formatting is preserved
- **Solution**: Use "Custom Code" mode instead

### **Scenario 2: Switching Between Modes**

- User creates content in Rich Text
- Switches to Custom Code
- Edits HTML
- Switches back to Rich Text
- React Quill **re-processes** HTML and strips classes again
- **Solution**: Stay in Custom Code mode once you add custom HTML

### **Scenario 3: Template Selection**

- Page uses "default" template which wraps content in containers
- Custom HTML's Tailwind classes may conflict with wrapper styles
- **Solution**: Use "custom" or "blank" template

## 🛠️ How to Use Custom Code Properly

### **Step 1: Create/Edit Page**

1. Go to **Admin → Pages → Create Page** (or Edit existing)
2. Click on **"Custom Code"** tab at the top of Content editor
3. Paste or write your complete HTML/CSS/JS

### **Step 2: Write Proper HTML Structure**

#### **Option A: Full HTML Document** (Recommended)

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Spine & Back Pain Therapy</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link
      href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700;800&display=swap"
      rel="stylesheet"
    />
    <style>
      /* Your custom CSS here */
      .hero-section {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        padding: 120px 20px;
      }
    </style>
  </head>
  <body>
    <!-- Your content with Tailwind classes -->
    <section class="hero-section text-white">
      <div class="container mx-auto max-w-6xl">
        <h1 class="text-5xl font-bold mb-6">Expert Spine Care</h1>
        <p class="text-xl mb-8">
          Comprehensive treatment for all types of spinal conditions
        </p>
        <a
          href="#contact"
          class="bg-white text-purple-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition"
        >
          Book Appointment
        </a>
      </div>
    </section>

    <script>
      // Your custom JavaScript
      document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener("click", function (e) {
          e.preventDefault();
          const target = document.querySelector(this.getAttribute("href"));
          if (target) {
            target.scrollIntoView({ behavior: "smooth" });
          }
        });
      });
    </script>
  </body>
</html>
```

**Benefits of Full HTML:**

- ✅ Renders in isolated iframe (no style conflicts)
- ✅ Complete control over document structure
- ✅ All CSS and JS preserved perfectly
- ✅ No header/footer from theme

#### **Option B: Partial HTML** (For pages with site header)

```html
<section
  class="hero bg-gradient-to-r from-purple-600 to-pink-600 text-white py-20"
>
  <div class="container mx-auto max-w-6xl px-4">
    <h1 class="text-5xl font-bold mb-6">Expert Spine Care</h1>
    <p class="text-xl mb-8">
      Comprehensive treatment for all types of spinal conditions
    </p>
    <a
      href="#contact"
      class="bg-white text-purple-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition inline-block"
    >
      Book Appointment
    </a>
  </div>
</section>

<section class="py-16 bg-gray-50">
  <div class="container mx-auto max-w-6xl px-4">
    <h2 class="text-4xl font-bold text-center mb-12">Conditions We Treat</h2>
    <div class="grid md:grid-cols-3 gap-8">
      <div class="bg-white p-6 rounded-lg shadow-md hover:shadow-xl transition">
        <h3 class="text-2xl font-semibold mb-3">Lower Back Pain</h3>
        <p class="text-gray-600">
          Acute and chronic lumbar pain affecting daily activities
        </p>
      </div>
      <!-- More cards -->
    </div>
  </div>
</section>
```

**Benefits of Partial HTML:**

- ✅ Keeps site header/footer navigation
- ✅ Integrates with theme styling
- ✅ Still preserves all Tailwind classes
- ✅ Can use shortcodes `[form id="1"]`

### **Step 3: Configure Page Settings**

1. **Template**:
   - For **Full HTML** → Select "Custom" template
   - For **Partial HTML** → Select "Blank" or "Custom" template

2. **Status**: Set to "Published" when ready

3. **Custom CSS/JS Fields** (Optional):
   - Use if you want to add styles/scripts separate from content
   - These are injected into `<head>` and before `</body>`

### **Step 4: Save and Test**

1. Click **"Save Page"**
2. Open the page on frontend
3. Right-click → Inspect Element
4. Verify all classes are present in the DOM

## 🎨 For Professional CMS: Should This Feature Exist?

### **YES - Essential for Modern CMS** ✅

**Why every good CMS needs custom code capability:**

1. **Flexibility**: Not everything fits pre-built templates
2. **Developer Power**: Professionals need raw HTML access
3. **Third-Party Integrations**: Custom scripts, widgets, embeds
4. **Marketing Pages**: Landing pages with specific designs
5. **A/B Testing**: Test different HTML/CSS variations

**Industry Examples:**

- ✅ **WordPress**: Classic Editor + Custom HTML block
- ✅ **Webflow**: Visual builder + Custom Code embeds
- ✅ **Wix**: Corvid for custom code
- ✅ **Squarespace**: Code blocks and injection
- ✅ **HubSpot**: Custom HTML modules

### **Best Practices for CMS Custom Code:**

#### **1. Multiple Editor Modes** (You have this! ✅)

```
Rich Text Editor   → For non-technical users
Block Editor       → For structured content
Custom Code        → For developers/advanced users
```

#### **2. Proper HTML Detection** (You have this! ✅)

- Auto-detect `<!DOCTYPE html>`
- Switch to appropriate rendering mode
- Isolate full HTML in iframe

#### **3. Security Considerations**

**Current Implementation**: ✅ Admin-only access
**Recommended Additions**:

- [ ] Input validation for XSS prevention
- [ ] Content Security Policy (CSP) headers
- [ ] Sandbox iframe with restricted permissions
- [ ] Code review/approval workflow for teams

#### **4. User Experience Features**

**You have**: ✅ Syntax highlighting, ✅ Live preview
**Could add**:

- [ ] Code templates library
- [ ] Snippet manager
- [ ] Version history/rollback
- [ ] Code validation/linting
- [ ] Preview in multiple viewports

#### **5. Template Handling** (You have this! ✅)

```javascript
// Your system correctly handles:
if (isFullHTML) {
  template = "custom-html";
  renderInIframe();
} else {
  applyTemplate();
  renderWithHeader();
}
```

## 🚀 Recommended Workflow

### **For Your Spine & Back Pain Page:**

1. **Go to**: Admin → Pages → Create Page

2. **Fill Basic Info**:
   - Title: "Spine & Back Pain Therapy"
   - Slug: "spine-back-pain-therapy"
   - Template: "Custom"

3. **Click "Custom Code" tab**

4. **Paste your HTML**:
   - Full HTML document with `<!DOCTYPE html>`
   - Include Tailwind CDN: `<script src="https://cdn.tailwindcss.com"></script>`
   - Add all your CSS in `<style>` tag
   - Add all your JS in `<script>` tag

5. **DO NOT switch back to Rich Text mode** - Stay in Custom Code

6. **Save Page**

7. **View on frontend** - All classes and scripts preserved!

## 📊 Comparison: When to Use Each Mode

| Feature                  | Rich Text          | Block Editor           | Custom Code                   |
| ------------------------ | ------------------ | ---------------------- | ----------------------------- |
| **Ease of Use**          | ⭐⭐⭐⭐⭐         | ⭐⭐⭐⭐               | ⭐⭐                          |
| **Visual Editing**       | ✅ WYSIWYG         | ✅ Visual blocks       | ❌ Code only                  |
| **Preserve CSS Classes** | ❌ Strips unknown  | ✅ Preserved in blocks | ✅ Fully preserved            |
| **Custom JavaScript**    | ❌ Not supported   | ❌ Not supported       | ✅ Full support               |
| **Tailwind CSS**         | ❌ Stripped        | ⚠️ Manual blocks       | ✅ Full support               |
| **Template Integration** | ✅ Yes             | ✅ Yes                 | ✅ Optional                   |
| **Best For**             | Basic pages, blogs | Structured content     | Landing pages, custom designs |

## ⚠️ Common Pitfalls to Avoid

### ❌ **DON'T DO THIS:**

1. **Create in Rich Text, switch to Custom Code, switch back to Rich Text**
   - Result: All custom classes stripped

2. **Paste HTML directly into Rich Text editor**
   - Result: React Quill sanitizes and strips classes

3. **Use "Default" template with full HTML document**
   - Result: Double headers, layout conflicts

4. **Mix Rich Text content with custom HTML**
   - Result: Inconsistent rendering

### ✅ **DO THIS:**

1. **Choose your editor mode FIRST, stick with it**
   - Custom Code for custom HTML
   - Rich Text for simple content

2. **Use appropriate template**
   - "Custom" or "Blank" for custom code
   - "Default" for standard pages

3. **Include Tailwind CDN in full HTML**
   - `<script src="https://cdn.tailwindcss.com"></script>`

4. **Test your HTML in isolation first**
   - Use CodePen, JSFiddle to verify HTML works
   - Then paste into Custom Code mode

## 🔧 Technical Implementation Details

### **How Content is Saved:**

```javascript
// In PageForm.jsx
const handleSubmit = async () => {
  const dataToSave = {
    ...formData,
    content: formData.content, // Saved exactly as is
  };
  await api.post("/pages", dataToSave);
};
```

### **How Content is Loaded:**

```javascript
// In PageForm.jsx
const fetchPage = async () => {
  const pageData = await api.get(`/pages/${id}`);

  // Auto-detect editor mode
  if (pageData.content.trim().startsWith("<!DOCTYPE")) {
    setEditorMode("code"); // ✅ Loads in Custom Code mode
  }

  setFormData(pageData); // Content unchanged
};
```

### **How Content is Rendered:**

```javascript
// In DynamicPage.jsx
if (isFullHTMLDocument(page.content)) {
  // Render in isolated iframe
  return <iframe srcDoc={page.content} />;
} else {
  // Render with ContentRenderer
  return (
    <ContentRenderer
      content={page.content} // Uses dangerouslySetInnerHTML
    />
  );
}
```

### **Why Tailwind Classes are Preserved:**

1. **In Custom Code Mode**: Content saved as raw string
2. **No sanitization**: CodeEditor doesn't process HTML
3. **Direct database storage**: String stored exactly as typed
4. **Frontend rendering**: `dangerouslySetInnerHTML` renders raw HTML
5. **Tailwind CDN**: Loaded in page, processes all classes

## 💡 Pro Tips

### **1. Use Tailwind Play for Development**

- Design your page at https://play.tailwindcss.com
- Copy final HTML to Custom Code editor
- All classes will work perfectly

### **2. Leverage Custom CSS/JS Fields**

Instead of inline styles, use the dedicated fields:

**Custom CSS Field**:

```css
/* Global page styles */
.hero-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.card-hover:hover {
  transform: translateY(-5px);
  transition: transform 0.3s ease;
}
```

**Custom JS Field**:

```javascript
// Smooth scroll
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute("href"));
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  });
});
```

### **3. Component Reusability**

Create a "snippets" document with reusable components:

```html
<!-- Reusable Card Component -->
<div class="bg-white p-6 rounded-lg shadow-md hover:shadow-xl transition">
  <div class="text-4xl mb-4">🎯</div>
  <h3 class="text-xl font-semibold mb-2">Title</h3>
  <p class="text-gray-600">Description text</p>
</div>
```

## 📚 Additional Resources

### **Your Project Files**:

- Page Editor: `frontend/src/pages/admin/PageForm.jsx`
- Frontend Renderer: `frontend/src/pages/DynamicPage.jsx`
- Content Renderer: `frontend/src/components/ContentRenderer.jsx`
- Code Editor: `frontend/src/components/CodeEditorFullscreen.jsx`

### **Related Documentation**:

- `CUSTOM_CODE_GUIDE.md` - Landing Page Builder custom code
- `LANDING_PAGES_DOCUMENTATION.md` - Landing page system
- `CUSTOM_CODE_FEATURE_TEST_REPORT.md` - Feature test results

---

## ✅ Summary

**Your System ALREADY SUPPORTS custom code properly!**

**Just remember:**

1. ✅ Use **"Custom Code"** tab for HTML/CSS/JS
2. ✅ Select **"Custom"** or **"Blank"** template
3. ✅ DON'T switch back to Rich Text after adding custom code
4. ✅ Include full HTML document with `<!DOCTYPE html>`
5. ✅ Add Tailwind CDN if using Tailwind classes

**Result**: All CSS classes, JavaScript, and custom HTML will be **perfectly preserved** and rendered on the frontend! 🎉

---

**Last Updated**: February 6, 2026
