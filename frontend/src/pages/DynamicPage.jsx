import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import api from "../utils/api";
import { blocksToHTML, isFullHTMLDocument } from "../utils/blocksToHTML";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ErrorPage from "../components/common/ErrorPage";
import PageSEO from "../components/common/PageSEO";
import ContentRenderer from "../components/ContentRenderer";
import { parseShortcodes } from "../utils/shortcodeParser";
import Header from "../components/Header";

export default function DynamicPage() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const iframeRef = useRef(null);
  const headNodesRef = useRef([]);
  const bodyNodesRef = useRef([]);

  // Auto-resize iframe to fit content
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data.type === "iframe-resize" && iframeRef.current) {
        const height = event.data.height;
        console.log("📏 Received height from iframe:", height + "px");
        if (height > 0) {
          // Add some padding to prevent scroll issues
          const adjustedHeight = height + 10;
          iframeRef.current.style.height = adjustedHeight + "px";
          console.log("📏 Iframe resized to:", adjustedHeight + "px");
        }
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  // Load Tailwind CDN dynamically
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://cdn.tailwindcss.com";
    script.async = true;
    document.head.appendChild(script);

    return () => {
      // Cleanup
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

  useEffect(() => {
    fetchPage();
  }, [slug]);

  // Inject head/body scripts for non-full-HTML pages and clean them up on change/unmount
  useEffect(() => {
    if (page?.isFullHTML) return; // Full HTML pages manage their own head/body

    // Remove any previously injected nodes to avoid duplicates
    headNodesRef.current.forEach((node) => node.remove());
    headNodesRef.current = [];
    bodyNodesRef.current.forEach((node) => node.remove());
    bodyNodesRef.current = [];

    if (page?.head_scripts) {
      const wrapper = document.createElement("div");
      wrapper.innerHTML = page.head_scripts;
      while (wrapper.firstChild) {
        const node = wrapper.firstChild;
        wrapper.removeChild(node);
        document.head.appendChild(node);
        headNodesRef.current.push(node);
      }
    }

    if (page?.body_scripts) {
      const wrapper = document.createElement("div");
      wrapper.innerHTML = page.body_scripts;
      while (wrapper.firstChild) {
        const node = wrapper.firstChild;
        wrapper.removeChild(node);
        document.body.appendChild(node);
        bodyNodesRef.current.push(node);
      }
    }

    return () => {
      headNodesRef.current.forEach((node) => node.remove());
      headNodesRef.current = [];
      bodyNodesRef.current.forEach((node) => node.remove());
      bodyNodesRef.current = [];
    };
  }, [page?.head_scripts, page?.body_scripts, page?.isFullHTML]);

  const fetchPage = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/pages/slug/${slug}`);

      console.log("🔍 API Response:", response.data);

      // Backend returns { page, seo } structure
      const pageData = response.data.page || response.data;

      console.log("📄 Page Data:", {
        title: pageData.title,
        slug: pageData.slug,
        status: pageData.status,
        template: pageData.template,
        contentLength: pageData.content?.length,
        contentType: typeof pageData.content,
        hasContent: !!pageData.content,
        first100Chars: pageData.content?.substring(0, 100),
      });

      // Check if page is published
      if (pageData.status !== "published") {
        setError("This page is not available");
        return;
      }

      // Check if content is a complete HTML document OR has extracted CSS/JS (body-only full HTML)
      const isFullHTML = isFullHTMLDocument(pageData.content);
      const hasExtractedStyles =
        pageData.custom_css && pageData.custom_css.length > 1000;
      const hasClassBasedContent =
        pageData.content &&
        (pageData.content.match(/class="/g) || []).length > 5;
      const isBodyOnlyFullHTML = hasExtractedStyles && hasClassBasedContent;

      console.log("🔍 Is Full HTML:", isFullHTML);
      console.log("🔍 Is Body-Only Full HTML:", isBodyOnlyFullHTML, {
        hasExtractedStyles,
        hasClassBasedContent,
      });

      if (isFullHTML || isBodyOnlyFullHTML) {
        // It's a full HTML document - override template to blank
        pageData.template = "custom-html";
        pageData.isFullHTML = true;
        console.log("✅ Set as full HTML page");
      }

      console.log("📦 Final Page Data:", {
        isFullHTML: pageData.isFullHTML,
        template: pageData.template,
        contentLength: pageData.content?.length,
        customCSSLength: pageData.custom_css?.length,
        customJSLength: pageData.custom_js?.length,
        hasCustomCSS: !!pageData.custom_css,
        hasCustomJS: !!pageData.custom_js,
      });

      // For full HTML pages, inject a script to auto-resize the iframe
      if (pageData.isFullHTML && pageData.content) {
        let modifiedContent = pageData.content;

        // Check if this is body-only HTML (no DOCTYPE/HTML tags) that needs reconstruction
        const isBodyOnly =
          !modifiedContent.toLowerCase().includes("<!doctype") &&
          !modifiedContent.toLowerCase().includes("<html");

        if (isBodyOnly && pageData.custom_css) {
          // Reconstruct complete HTML document with extracted CSS
          console.log(
            "🔧 Reconstructing full HTML from body-only content with extracted CSS",
          );
          modifiedContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${pageData.title || "Page"}</title>
  <style>
${pageData.custom_css}
  </style>
  ${pageData.head_scripts || ""}
</head>
<body>
${pageData.content}
${pageData.custom_js ? `<script>${pageData.custom_js}</script>` : ""}
${pageData.body_scripts || ""}
</body>
</html>`;
        } else {
          // Complete HTML document - just inject tracking scripts
          // Inject head_scripts before </head>
          if (pageData.head_scripts) {
            const headCloseTag = modifiedContent
              .toLowerCase()
              .indexOf("</head>");
            if (headCloseTag !== -1) {
              modifiedContent =
                modifiedContent.substring(0, headCloseTag) +
                "\n" +
                pageData.head_scripts +
                "\n" +
                modifiedContent.substring(headCloseTag);
            }
          }

          // Inject body_scripts before </body>
          if (pageData.body_scripts) {
            const bodyCloseTag = modifiedContent
              .toLowerCase()
              .lastIndexOf("</body>");
            if (bodyCloseTag !== -1) {
              modifiedContent =
                modifiedContent.substring(0, bodyCloseTag) +
                "\n" +
                pageData.body_scripts +
                "\n" +
                modifiedContent.substring(bodyCloseTag);
            }
          }
        }

        const resizeScript = `
          <script>
            (function() {
              function sendHeight() {
                const height = Math.max(
                  document.body.scrollHeight,
                  document.documentElement.scrollHeight,
                  document.body.offsetHeight,
                  document.documentElement.offsetHeight,
                  document.body.clientHeight,
                  document.documentElement.clientHeight
                );
                window.parent.postMessage({ type: 'iframe-resize', height: height }, '*');
                console.log('📏 Sending height:', height);
              }
              
              // Send height on load
              if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', sendHeight);
              } else {
                sendHeight();
              }
              
              // Send height after images load
              window.addEventListener('load', function() {
                setTimeout(sendHeight, 100);
                setTimeout(sendHeight, 500);
                setTimeout(sendHeight, 1000);
              });
              
              // Observe DOM changes
              const observer = new MutationObserver(sendHeight);
              observer.observe(document.body, { childList: true, subtree: true });
            })();
          </script>
        `;

        // Inject the resize script before closing body tag
        if (modifiedContent.includes("</body>")) {
          modifiedContent = modifiedContent.replace(
            "</body>",
            resizeScript + "</body>",
          );
        }

        // Update the page content with all injected scripts
        pageData.content = modifiedContent;
      }

      setPage(pageData);
    } catch (err) {
      console.error("Failed to fetch page:", err);
      if (err.response?.status === 404) {
        setError("Page not found");
      } else if (err.response?.status === 500 || !err.response) {
        setError("Server error - Please make sure the database is connected");
      } else {
        setError("Unable to load page");
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading page..." />;
  }

  if (error || !page) {
    return <ErrorPage message={error || "Page not found"} />;
  }

  return (
    <div
      style={page.isFullHTML ? { margin: 0, padding: 0, lineHeight: 0 } : {}}
    >
      <PageSEO
        title={page.title}
        metaTitle={page.meta_title}
        description={page.excerpt}
        metaDescription={page.meta_description}
        keywords={page.meta_keywords}
        canonicalUrl={page.canonical_url}
        customCSS={page.custom_css}
        includePreviewStyles={!page.isFullHTML}
      />

      {/* Inject custom CSS in head if page has it */}
      {page.custom_css && (
        <style dangerouslySetInnerHTML={{ __html: page.custom_css }} />
      )}

      {/* Header Navigation - hide for full HTML pages and blank template */}
      {!page.isFullHTML && page.template !== "blank" && <Header />}
      {/* Show header if explicitly enabled for full HTML pages */}
      {(() => {
        console.log("🔍 Header Check:", {
          isFullHTML: page.isFullHTML,
          show_header: page.show_header,
          template: page.template,
          shouldShowHeader: page.isFullHTML && page.show_header,
        });
        return page.isFullHTML && page.show_header && <Header />;
      })()}

      {/* Page Content */}
      {page.isFullHTML ? (
        // Full HTML document - render in iframe for proper isolation
        <div
          style={{
            margin: 0,
            padding: 0,
            background: "transparent",
            lineHeight: 0,
            fontSize: 0,
          }}
        >
          <iframe
            ref={iframeRef}
            srcDoc={page.content}
            style={{
              width: "100%",
              minHeight: "500px",
              border: "none",
              display: "block",
              overflow: "hidden",
              margin: 0,
              padding: 0,
              verticalAlign: "bottom",
            }}
            title={page.title}
            scrolling="no"
          />
        </div>
      ) : page.template === "blank" ? (
        // Blank template - no header, no padding, just content with custom CSS/JS
        <div className="dynamic-page">
          <ContentRenderer
            content={
              Array.isArray(page.content)
                ? blocksToHTML(page.content)
                : page.content
            }
            className="page-content-wrapper"
          />
        </div>
      ) : (
        // Regular page content with header padding
        <div style={{ paddingTop: "80px" }}>
          <div className="dynamic-page">
            {/* Render based on template */}
            {page.template === "custom" ? (
              // Custom template - render content as-is without wrappers
              <ContentRenderer
                content={
                  Array.isArray(page.content)
                    ? blocksToHTML(page.content)
                    : page.content
                }
                className="page-content-wrapper"
              />
            ) : (
              // Default template with container and header
              <div
                className="min-h-screen"
                style={{ background: "#f9fafb", padding: "2rem" }}
              >
                <div
                  style={{
                    maxWidth: "1200px",
                    margin: "0 auto",
                    background: "white",
                    padding: "3rem",
                    borderRadius: "0.5rem",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                  }}
                >
                  {/* Page Header - Only show if hide_title is false */}
                  {page.title && !page.hide_title && (
                    <header style={{ marginBottom: "2rem" }}>
                      <h1
                        style={{
                          fontSize: "2.5rem",
                          fontWeight: "bold",
                          marginBottom: "1rem",
                          color: "#111827",
                          lineHeight: "1.2",
                        }}
                      >
                        {page.title}
                      </h1>
                      {page.excerpt && (
                        <p style={{ fontSize: "1.125rem", color: "#6b7280" }}>
                          {page.excerpt}
                        </p>
                      )}
                    </header>
                  )}

                  {/* Page Content - Render with all Tailwind classes preserved */}
                  <ContentRenderer
                    content={
                      Array.isArray(page.content)
                        ? blocksToHTML(page.content)
                        : page.content
                    }
                    className="preview-content"
                    style={{ fontSize: "1.125rem", color: "#374151" }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Custom JavaScript */}
      {page.custom_js && (
        <script
          type="text/javascript"
          dangerouslySetInnerHTML={{ __html: page.custom_js }}
        />
      )}
    </div>
  );
}
