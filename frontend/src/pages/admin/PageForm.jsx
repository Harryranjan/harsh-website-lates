import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import api from "../../utils/api";
import {
  Spinner,
  ImageUpload,
  Modal,
  BlockEditor,
  LivePreview,
  TrackingScriptsSection,
} from "../../components/ui";
import CodeEditorFullscreen from "../../components/CodeEditorFullscreen";
import { beautifyHTML, minifyHTML } from "../../utils/htmlFormatter";

export default function PageForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [autoSaving, setAutoSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalMessage, setModalMessage] = useState("");
  const [editorMode, setEditorMode] = useState("rich"); // "rich", "block", or "code"
  const [showPreview, setShowPreview] = useState(false);
  const [isFullHTML, setIsFullHTML] = useState(false);
  const autoSaveTimeoutRef = useRef(null);
  const customCodeSectionRef = useRef(null);
  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    content: "",
    excerpt: "",
    featured_image: "",
    template: "default",
    status: "draft",
    is_homepage: false,
    show_in_menu: true,
    hide_title: false,
    show_header: true,
    menu_order: 0,
    parent_id: null,
    meta_title: "",
    meta_description: "",
    meta_keywords: "",
    custom_css: "",
    custom_js: "",
    head_scripts: "",
    body_scripts: "",
  });

  const [allPages, setAllPages] = useState([]);
  const [slugEdited, setSlugEdited] = useState(false);

  useEffect(() => {
    fetchAllPages();
    if (isEditing) {
      fetchPage();
    }
  }, [id]);

  // Detect full HTML and auto-switch to Custom Code mode
  useEffect(() => {
    const isFull = isFullHTMLDocument(formData.content);
    setIsFullHTML(isFull);

    // Auto-switch to Custom Code mode for full HTML documents
    if (isFull && editorMode !== "code") {
      setEditorMode("code");

      // Auto-scroll to Custom Code section after a short delay
      setTimeout(() => {
        if (customCodeSectionRef.current) {
          customCodeSectionRef.current.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      }, 300);
    }
  }, [formData.content]);

  // Auto-save effect
  useEffect(() => {
    if (!isEditing || !formData.title) return; // Only auto-save when editing existing pages

    // Clear previous timeout
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    // Set new timeout for auto-save (30 seconds after last change)
    autoSaveTimeoutRef.current = setTimeout(() => {
      handleAutoSave();
    }, 30000); // 30 seconds

    // Cleanup on unmount
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [formData]);

  const fetchAllPages = async () => {
    try {
      const response = await api.get("/pages", { params: { limit: 100 } });
      setAllPages(response.data.pages);
    } catch (error) {
      console.error("Failed to fetch pages:", error);
    }
  };

  const fetchPage = async () => {
    try {
      const response = await api.get(`/pages/${id}`);
      const pageData = response.data.page;

      // Detect editor mode based on content type
      if (Array.isArray(pageData.content)) {
        setEditorMode("block");
        setIsFullHTML(false);
      } else if (typeof pageData.content === "string") {
        const trimmedContent = pageData.content.trim().toLowerCase();

        // Enhanced full HTML detection
        const startsWithDoctype =
          trimmedContent.startsWith("<!doctype") ||
          trimmedContent.startsWith("<html");
        const hasClassAttributes =
          (pageData.content.match(/class="/g) || []).length > 5;
        const hasSectionTags =
          pageData.content.includes("<section") ||
          pageData.content.includes("<div class=");
        const hasStyleTags =
          pageData.content.includes("<style>") ||
          pageData.content.includes("var(--");

        const isFullHTML =
          startsWithDoctype ||
          (hasClassAttributes && (hasSectionTags || hasStyleTags));

        // Check if it's a full HTML document
        if (isFullHTML) {
          // If content is full HTML, it's custom code
          setEditorMode("code");
          setIsFullHTML(true);
          console.log(
            "✅ Auto-detected full HTML document - opening in Custom Code mode",
          );
        } else {
          setEditorMode("rich");
          setIsFullHTML(false);
          // Ensure content is a string for ReactQuill
          if (!pageData.content) {
            pageData.content = "";
          }
        }
      } else {
        setEditorMode("rich");
        setIsFullHTML(false);
        pageData.content = "";
      }

      // Ensure hide_title has a default value if not present
      if (pageData.hide_title === undefined || pageData.hide_title === null) {
        pageData.hide_title = false;
      }

      // Ensure textarea fields are never null (causes React warning)
      pageData.custom_css = pageData.custom_css || "";
      pageData.custom_js = pageData.custom_js || "";
      pageData.head_scripts = pageData.head_scripts || "";
      pageData.body_scripts = pageData.body_scripts || "";
      pageData.excerpt = pageData.excerpt || "";
      pageData.meta_title = pageData.meta_title || "";
      pageData.meta_description = pageData.meta_description || "";
      pageData.meta_keywords = pageData.meta_keywords || "";

      setFormData(pageData);
      console.log("Loaded page data:", pageData); // Debug log
    } catch (error) {
      console.error("Failed to fetch page:", error);
      alert("Failed to load page");
    } finally {
      setLoading(false);
    }
  };

  const generateSlug = (title) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    // If user edits the slug field, mark slug as manually edited.
    if (name === "slug") {
      if (value === "") {
        setSlugEdited(false);
      } else {
        setSlugEdited(true);
      }
    }

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    // Auto-generate slug from title while creating a new page,
    // but only if the slug hasn't been manually edited yet.
    if (name === "title" && !isEditing && !slugEdited) {
      setFormData((prev) => ({
        ...prev,
        slug: generateSlug(value),
      }));
    }
  };

  const handleContentChange = (value) => {
    setFormData((prev) => ({ ...prev, content: value }));
  };

  // Helper function to check if content is a full HTML document
  const isFullHTMLDocument = (content) => {
    if (!content || typeof content !== "string") return false;
    const trimmed = content.trim().toLowerCase();

    // Check if it starts with DOCTYPE or HTML tag
    if (trimmed.startsWith("<!doctype") || trimmed.startsWith("<html")) {
      return true;
    }

    // Check if content has complex HTML structure with classes
    // (indicates it's a styled HTML page, not simple rich text)
    const hasClassAttributes = (content.match(/class="/g) || []).length > 5;
    const hasSectionTags =
      content.includes("<section") || content.includes("<div class=");
    const hasStyleTags =
      content.includes("<style>") || content.includes("var(--");

    // If it has many class attributes AND section/div structure, it's full HTML
    return hasClassAttributes && (hasSectionTags || hasStyleTags);
  };

  // Extract CSS and JS from full HTML document into separate fields
  const handleExtractCSSJS = () => {
    if (!isFullHTMLDocument(formData.content)) {
      alert(
        "This feature only works with full HTML documents.\n\nYour content doesn't appear to be a complete HTML document.",
      );
      return;
    }

    const content = formData.content.trim();

    let extractedCSS = "";
    let extractedJS = "";
    let extractedHeadScripts = "";
    let cleanBodyHTML = "";

    // Extract all CSS from <style> tags
    const styleMatches = content.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi);
    for (const match of styleMatches) {
      extractedCSS += match[1].trim() + "\n\n";
    }

    // Extract head content (excluding style tags and basic meta)
    const headMatch = content.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
    if (headMatch) {
      let headContent = headMatch[1];
      // Remove style tags, meta charset, viewport, and title (these are handled by the system)
      headContent = headContent
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
        .replace(/<meta\s+charset[^>]*>/gi, "")
        .replace(/<meta\s+name="viewport"[^>]*>/gi, "")
        .replace(/<title[^>]*>[\s\S]*?<\/title>/gi, "")
        .trim();

      if (headContent) {
        extractedHeadScripts = headContent;
      }
    }

    // Extract body content
    const bodyMatch = content.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    let bodyContent;

    if (bodyMatch) {
      // Full HTML document with <body> tag
      bodyContent = bodyMatch[1];
    } else {
      // Body-only content (no <body> tag) - use the whole content
      bodyContent = content;
    }

    // Extract and remove all <script> tags from body
    const scriptMatches = bodyContent.matchAll(
      /<script[^>]*>([\s\S]*?)<\/script>/gi,
    );
    for (const match of scriptMatches) {
      // Only extract inline scripts, not external ones
      if (!match[0].includes("src=")) {
        extractedJS += match[1].trim() + "\n\n";
      }
      bodyContent = bodyContent.replace(match[0], "");
    }

    cleanBodyHTML = bodyContent.trim();

    // Update form data with extracted values (replace, don't append)
    setFormData((prev) => ({
      ...prev,
      custom_css: extractedCSS.trim(), // Replace existing CSS
      custom_js: extractedJS.trim(), // Replace existing JS
      head_scripts: extractedHeadScripts || prev.head_scripts,
      content: cleanBodyHTML, // Just the body HTML without scripts
      template: "blank", // Use blank template to ensure custom CSS/JS are applied
    }));

    // Keep in Custom Code mode so user can see the extracted body HTML

    alert(
      `✅ Extraction Complete!\n\n` +
        `CSS: ${extractedCSS ? extractedCSS.split("\n").length + " lines" : "None found"}\n` +
        `JavaScript: ${extractedJS ? extractedJS.split("\n").length + " lines" : "None found"}\n` +
        `Head Scripts: ${extractedHeadScripts ? "Extracted" : "None"}\n\n` +
        `✨ The page has been converted to use separate CSS/JS fields.\n` +
        `📝 Content now shows only the body HTML (check Custom Code tab).\n` +
        `💾 Click "Save Page" to apply changes.\n\n` +
        `After saving, your page will render with all CSS and JavaScript properly applied!`,
    );
  };

  const handleEditorModeChange = (mode) => {
    const previousMode = editorMode;

    // PREVENT switching to Rich Text or Block Editor if content is a full HTML document
    if (
      (mode === "rich" || mode === "block") &&
      isFullHTMLDocument(formData.content)
    ) {
      alert(
        `⚠️ Cannot switch to ${mode === "rich" ? "Rich Text" : "Block Editor"} mode for full HTML documents.\n\nThis page contains a complete HTML document with custom CSS and JavaScript.\n\n${mode === "rich" ? "Rich Text" : "Block Editor"} mode would strip all styling and structure.\n\nPlease use 'Custom Code' mode to edit this page.`,
      );
      return; // Don't switch mode
    }

    setEditorMode(mode);

    // Convert content format when switching modes
    if (mode === "block" && typeof formData.content === "string") {
      // Converting from rich text/code to blocks: start with empty blocks
      setFormData((prev) => ({ ...prev, content: [] }));
    } else if (
      (mode === "rich" || mode === "code") &&
      Array.isArray(formData.content)
    ) {
      // Converting from blocks to rich text/code: preserve content if possible
      if (formData.content && formData.content.length > 0) {
        console.log("Block content exists, keeping as is for now");
      }
    } else if (
      mode === "code" &&
      previousMode === "rich" &&
      typeof formData.content === "string"
    ) {
      // When switching from Rich Text to Custom Code, ALWAYS show complete HTML document
      const completeHTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${formData.title || "Page"}</title>
  <script src="https://cdn.tailwindcss.com"></script>
${formData.head_scripts ? `  ${formData.head_scripts}\n` : ""}${
        formData.custom_css
          ? `  <style>\n${formData.custom_css
              .split("\n")
              .map((line) => "    " + line)
              .join("\n")}\n  </style>\n`
          : "  <style>\n    /* Add your custom CSS here */\n    body {\n      font-family: Arial, sans-serif;\n    }\n  </style>\n"
      }</head>
<body>
  
${beautifyHTML(formData.content)
  .split("\n")
  .map((line) => "  " + line)
  .join("\n")}
  
${
  formData.custom_js
    ? `  <script>\n${formData.custom_js
        .split("\n")
        .map((line) => "    " + line)
        .join("\n")}\n  </script>\n`
    : '  <script>\n    // Add your custom JavaScript here\n    console.log("Page loaded");\n  </script>\n'
}${formData.body_scripts ? `  ${formData.body_scripts}\n` : ""}</body>
</html>`;

      setFormData((prev) => ({ ...prev, content: completeHTML }));
    } else if (
      mode === "rich" &&
      previousMode === "code" &&
      typeof formData.content === "string"
    ) {
      // When switching from Custom Code to Rich Text
      let content = formData.content;

      // Check if it's a complete HTML document
      if (
        content.trim().toLowerCase().startsWith("<!doctype") ||
        content.trim().toLowerCase().startsWith("<html")
      ) {
        // Don't extract from full HTML documents - they should stay in Code mode
        // Just keep the content as-is
        console.warn(
          "Full HTML documents should be edited in Custom Code mode. Keeping as-is.",
        );
        // Don't modify the content - leave it as complete HTML
        return;
      } else if (content.includes("<!DOCTYPE") || content.includes("<html")) {
        // Legacy check - extract CSS/JS only if user really wants Rich Text mode
        // Extract CSS
        const cssMatch = content.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
        if (cssMatch) {
          setFormData((prev) => ({ ...prev, custom_css: cssMatch[1].trim() }));
        }

        // Extract head scripts
        const headScriptsMatch = content.match(
          /<head[^>]*>([\s\S]*?)<\/head>/i,
        );
        if (headScriptsMatch) {
          const headContent = headScriptsMatch[1];
          // Remove style tags and extract remaining scripts/meta
          const cleanHead = headContent
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
            .replace(/<meta[^>]*>/gi, "")
            .replace(/<title[^>]*>[\s\S]*?<\/title>/gi, "")
            .trim();
          if (cleanHead) {
            setFormData((prev) => ({ ...prev, head_scripts: cleanHead }));
          }
        }

        // Extract body content (HTML)
        const bodyMatch = content.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        if (bodyMatch) {
          let bodyContent = bodyMatch[1];

          // Extract and remove JS from body
          const scriptMatches = bodyContent.matchAll(
            /<script[^>]*>([\s\S]*?)<\/script>/gi,
          );
          let extractedJS = "";
          for (const match of scriptMatches) {
            extractedJS += match[1].trim() + "\n\n";
            bodyContent = bodyContent.replace(match[0], "");
          }

          if (extractedJS.trim()) {
            setFormData((prev) => ({ ...prev, custom_js: extractedJS.trim() }));
          }

          // Minify the remaining HTML
          content = minifyHTML(bodyContent.trim());
        }

        setFormData((prev) => ({ ...prev, content }));
      } else {
        // Just minify HTML
        content = minifyHTML(content);
        setFormData((prev) => ({ ...prev, content }));
      }
    }
  };

  const handleAutoSave = async () => {
    if (!isEditing || saving || autoSaving) return;

    try {
      setAutoSaving(true);
      await api.put(`/pages/${id}`, formData);
      setLastSaved(new Date());
    } catch (error) {
      console.error("Auto-save failed:", error);
    } finally {
      setAutoSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Prepare data to save
      let dataToSave = { ...formData };

      // If saving in Custom Code mode with a FULL HTML document, set blank template
      if (editorMode === "code" && isFullHTMLDocument(formData.content)) {
        // For full HTML documents, set blank template to render in iframe
        dataToSave.template = "blank";
        // Note: We do NOT clear custom_css/custom_js anymore
        // Users can now use the "Extract CSS/JS" button to separate them
      }

      console.log("Submitting formData:", dataToSave); // Debug log
      if (isEditing) {
        await api.put(`/pages/${id}`, dataToSave);
        setModalMessage("Page updated successfully!");
      } else {
        await api.post("/pages", dataToSave);
        setModalMessage("Page created successfully!");
      }
      setShowModal(true);
    } catch (error) {
      console.error("Failed to save page:", error);
      alert(error.response?.data?.message || "Failed to save page");
    } finally {
      setSaving(false);
    }
  };

  const quillModules = {
    toolbar: [
      [{ header: [1, 2, 3, 4, 5, 6, false] }],
      ["bold", "italic", "underline", "strike"],
      [{ list: "ordered" }, { list: "bullet" }],
      [{ color: [] }, { background: [] }],
      [{ align: [] }],
      ["link", "image", "video"],
      ["clean"],
    ],
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div>
      <Helmet>
        <title>
          {isEditing ? "Edit Page" : "Create Page"} - Admin Dashboard
        </title>
      </Helmet>

      {/* Back Button */}
      <button
        onClick={() => navigate("/admin/pages")}
        className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition"
      >
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19l-7-7 7-7"
          />
        </svg>
        Back to Pages
      </button>

      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            {isEditing ? "Edit Page" : "Create New Page"}
          </h1>
          <p className="text-gray-600 mt-1 text-sm sm:text-base">
            {isEditing
              ? "Update page information"
              : "Add a new page to your website"}
          </p>
        </div>

        <div className="flex items-center gap-4">
          {/* Preview Toggle Button */}
          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
              showPreview
                ? "bg-blue-600 text-white hover:bg-blue-700"
                : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
            }`}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
              />
            </svg>
            <span className="font-medium">
              {showPreview ? "Hide Preview" : "Show Preview"}
            </span>
          </button>

          {/* Auto-save indicator */}
          {isEditing && (
            <div className="flex items-center gap-2 text-sm">
              {autoSaving ? (
                <div className="flex items-center gap-2 text-blue-600">
                  <Spinner size="sm" />
                  <span>Saving...</span>
                </div>
              ) : lastSaved ? (
                <div className="flex items-center gap-2 text-green-600">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  <span>Saved {new Date(lastSaved).toLocaleTimeString()}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-gray-500">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <span>Auto-save enabled</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Form Section */}
      <div>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Full HTML Page Indicator */}
          {isFullHTML && (
            <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-blue-800 rounded-lg shadow-lg p-6 border-2 border-blue-500">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 text-yellow-300">
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                    />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold mb-2 text-yellow-300">
                    🎨 Full HTML Custom Page
                  </h3>
                  <p className="text-gray-100 text-sm mb-3 font-medium">
                    This page contains a complete HTML document with embedded
                    CSS and JavaScript. The content editor below shows the full
                    HTML structure.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-3 py-1 bg-yellow-400 text-blue-900 rounded-full text-xs font-bold">
                      ✓ Custom Code Mode
                    </span>
                    <span className="px-3 py-1 bg-red-500 text-white rounded-full text-xs font-bold">
                      🔒 Rich Text Disabled
                    </span>
                    <span className="px-3 py-1 bg-green-500 text-white rounded-full text-xs font-bold">
                      📦 Template: Blank
                    </span>
                  </div>
                  <p className="text-yellow-200 text-sm mt-3 font-medium">
                    💡 <strong className="text-yellow-300">Tip:</strong> Use the
                    "Extract CSS/JS" button to separate styles and scripts into
                    Advanced Settings fields for better organization.
                  </p>
                </div>
              </div>
            </div>
          )}
          {/* Basic Information */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Basic Information
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Page Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  required
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter page title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Slug <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="slug"
                  value={formData.slug}
                  onChange={handleInputChange}
                  required
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="page-url-slug"
                />
                <p className="text-xs text-gray-500 mt-1">
                  URL-friendly version of the page name
                </p>
              </div>

              {!isFullHTML && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Excerpt
                  </label>
                  <textarea
                    name="excerpt"
                    value={formData.excerpt}
                    onChange={handleInputChange}
                    rows={3}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Brief description of the page"
                  />
                </div>
              )}

              <div ref={customCodeSectionRef}>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700">
                    {isFullHTML ? (
                      <span className="flex items-center gap-2">
                        <span>Custom HTML Code</span>
                        <span className="px-2 py-0.5 bg-purple-600 text-white text-xs font-bold rounded shadow-sm">
                          ✨ Full HTML
                        </span>
                      </span>
                    ) : (
                      "Content"
                    )}
                  </label>
                  <div className="flex items-center gap-2">
                    {/* Hide Rich Text/Block Editor tabs completely for Full HTML */}
                    {!isFullHTML && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleEditorModeChange("rich")}
                          className={`px-3 py-1 text-sm rounded-lg transition ${
                            editorMode === "rich"
                              ? "bg-blue-600 text-white"
                              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                          }`}
                          title="Rich text editor with formatting toolbar"
                        >
                          Rich Text
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditorModeChange("block")}
                          className={`px-3 py-1 text-sm rounded-lg transition ${
                            editorMode === "block"
                              ? "bg-blue-600 text-white"
                              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                          }`}
                          title="Drag-and-drop block editor"
                        >
                          Block Editor
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleEditorModeChange("code")}
                      className={`px-4 py-2 text-sm rounded-lg transition font-bold ${
                        editorMode === "code"
                          ? "bg-blue-600 text-white shadow-lg border-2 border-blue-700"
                          : "bg-white text-gray-900 border-2 border-gray-300 hover:bg-gray-50"
                      }`}
                      title="Custom Code editor - preserves all HTML, CSS, and JavaScript"
                    >
                      {isFullHTML
                        ? "✨ Full HTML Editor (Safe Mode)"
                        : "Custom Code"}
                    </button>

                    {/* Extract CSS/JS Button - only show when in Code mode with full HTML */}
                    {editorMode === "code" &&
                      isFullHTMLDocument(formData.content) && (
                        <button
                          type="button"
                          onClick={handleExtractCSSJS}
                          className="ml-2 px-3 py-1 text-sm rounded-lg transition bg-green-600 text-white hover:bg-green-700 flex items-center gap-1"
                          title="Extract CSS and JavaScript into separate Advanced Settings fields"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                            />
                          </svg>
                          Extract CSS/JS
                        </button>
                      )}
                  </div>
                </div>
                {editorMode === "rich" && (
                  <div className="mb-2 flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <svg
                      className="w-5 h-5 text-blue-600 flex-shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <p className="text-xs text-blue-800">
                      <strong>Tip:</strong> Click "Custom Code" tab to view and
                      edit the raw HTML/CSS/JS code of your content
                    </p>
                  </div>
                )}
                {editorMode === "code" && (
                  <div className="mb-2 flex items-center gap-2 bg-purple-50 border border-purple-200 rounded-lg p-3">
                    <svg
                      className="w-5 h-5 text-purple-600 flex-shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                      />
                    </svg>
                    <p className="text-xs text-gray-700 font-medium">
                      <strong className="text-gray-900">
                        Custom Code Mode:
                      </strong>{" "}
                      Edit the raw HTML, CSS, and JavaScript. Changes here will
                      appear in Rich Text mode.
                    </p>
                  </div>
                )}

                {editorMode === "rich" && !isFullHTML ? (
                  <div className="border border-gray-300 rounded-lg overflow-hidden">
                    <ReactQuill
                      theme="snow"
                      value={
                        typeof formData.content === "string"
                          ? formData.content
                          : ""
                      }
                      onChange={handleContentChange}
                      modules={quillModules}
                      className="bg-white"
                      style={{ minHeight: "300px" }}
                    />
                  </div>
                ) : editorMode === "block" && !isFullHTML ? (
                  <BlockEditor
                    value={
                      Array.isArray(formData.content) ? formData.content : []
                    }
                    onChange={(blocks) => {
                      setFormData((prev) => ({ ...prev, content: blocks }));
                    }}
                  />
                ) : (
                  <CodeEditorFullscreen
                    value={
                      typeof formData.content === "string"
                        ? formData.content
                        : ""
                    }
                    onChange={(value) => handleContentChange(value)}
                    language="HTML/CSS/JS"
                    minHeight="600px"
                    placeholder={`<!DOCTYPE html>\\n<html lang="en">\\n<head>\\n  <meta charset="UTF-8">\\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\\n  <title>Your Custom Page</title>\\n  <script src="https://cdn.tailwindcss.com"></script>\\n</head>\\n<body>\\n  <!-- Your custom HTML here -->\\n  <div class="container mx-auto p-8">\\n    <h1 class="text-4xl font-bold">Hello World!</h1>\\n  </div>\\n</body>\\n</html>`}
                  />
                )}
              </div>

              {!isFullHTML && (
                <div>
                  <ImageUpload
                    label="Featured Image"
                    name="featured_image"
                    value={formData.featured_image}
                    onChange={(value) =>
                      setFormData((prev) => ({
                        ...prev,
                        featured_image: value,
                      }))
                    }
                  />
                </div>
              )}
            </div>
          </div>

          {/* Page Settings */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Page Settings
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Template
                </label>
                <select
                  name="template"
                  value={formData.template}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="default">Default</option>
                  <option value="about">About</option>
                  <option value="services">Services</option>
                  <option value="contact">Contact</option>
                  <option value="custom">Custom</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Parent Page
                </label>
                <select
                  name="parent_id"
                  value={formData.parent_id || ""}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">None (Top Level)</option>
                  {allPages
                    .filter((p) => p.id !== parseInt(id))
                    .map((page) => (
                      <option key={page.id} value={page.id}>
                        {page.title}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Menu Order
                </label>
                <input
                  type="number"
                  name="menu_order"
                  value={formData.menu_order}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0"
                />
              </div>
            </div>

            <div className="mt-4 space-y-3 border-t border-gray-200 pt-4">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                Display Options
              </p>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="show_in_menu"
                  checked={formData.show_in_menu}
                  onChange={handleInputChange}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">
                  Show in navigation menu
                </span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="hide_title"
                  checked={formData.hide_title}
                  onChange={handleInputChange}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">
                  Hide page title on frontend
                </span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="show_header"
                  checked={formData.show_header !== false}
                  onChange={handleInputChange}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">
                  Show header & navigation menu
                  {isFullHTML && (
                    <span className="text-purple-600 font-medium ml-1">
                      (Full HTML)
                    </span>
                  )}
                </span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="is_homepage"
                  checked={formData.is_homepage}
                  onChange={handleInputChange}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">Set as homepage</span>
              </label>
            </div>
          </div>

          {/* SEO Settings */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              SEO Settings
              {isFullHTML && (
                <span className="ml-2 text-xs font-normal text-gray-500">
                  (Optional - can use meta tags in HTML)
                </span>
              )}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Meta Title
                </label>
                <input
                  type="text"
                  name="meta_title"
                  value={formData.meta_title}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="SEO title for search engines"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Meta Description
                </label>
                <textarea
                  name="meta_description"
                  value={formData.meta_description}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="SEO description for search engines"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Meta Keywords
                </label>
                <input
                  type="text"
                  name="meta_keywords"
                  value={formData.meta_keywords}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="keyword1, keyword2, keyword3"
                />
              </div>
            </div>
          </div>

          {/* Advanced Settings */}
          <div
            className={`rounded-lg shadow-sm p-6 ${
              isFullHTML
                ? "bg-gradient-to-br from-purple-50 to-indigo-50 border-2 border-purple-200"
                : "bg-white"
            }`}
          >
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Advanced Settings
              {isFullHTML && (
                <span className="ml-2 text-sm font-normal text-purple-600">
                  ✨ Use "Extract CSS/JS" to populate these
                </span>
              )}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Custom CSS
                </label>
                <textarea
                  name="custom_css"
                  value={formData.custom_css}
                  onChange={handleInputChange}
                  rows={5}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="/* Custom CSS for this page */"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Custom JavaScript
                </label>
                <textarea
                  name="custom_js"
                  value={formData.custom_js}
                  onChange={handleInputChange}
                  rows={5}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="// Custom JavaScript for this page"
                />
              </div>
            </div>
          </div>

          {/* Tracking & Analytics Scripts */}
          <TrackingScriptsSection
            headScripts={formData.head_scripts}
            bodyScripts={formData.body_scripts}
            onHeadScriptsChange={(value) =>
              setFormData((prev) => ({ ...prev, head_scripts: value }))
            }
            onBodyScriptsChange={(value) =>
              setFormData((prev) => ({ ...prev, body_scripts: value }))
            }
          />

          {/* Form Actions */}
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate("/admin/pages")}
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "Saving..." : isEditing ? "Update Page" : "Create Page"}
            </button>
          </div>
        </form>
      </div>

      {/* Full-Screen Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="w-full h-full bg-white flex flex-col">
            {/* Modal Content with Integrated Header */}
            <div className="flex-1 overflow-hidden">
              <LivePreview
                content={formData.content}
                title={formData.title}
                template={formData.template}
                customCSS={formData.custom_css}
                customJS={formData.custom_js}
                headScripts={formData.head_scripts}
                bodyScripts={formData.body_scripts}
                onClose={() => setShowPreview(false)}
                showTitle={true}
                pageTitle={formData.title || "Untitled Page"}
              />
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          navigate("/admin/pages");
        }}
        type="success"
        title="Success!"
        message={modalMessage}
        autoClose={true}
        autoCloseDuration={2000}
      />
    </div>
  );
}
