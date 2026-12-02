// Frontend/src/utils/print.js

export const printComponent = (component) => {
  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  // Extract all active <style> and <link rel="stylesheet"> tags from the document head/body
  const headElements = Array.from(
    document.querySelectorAll('style, link[rel="stylesheet"]')
  )
    .map((node) => node.outerHTML)
    .join("\n");

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <base href="${window.location.origin}/" />
        <title>Print Document</title>
        ${headElements}
        <style>
          *, *::before, *::after {
            box-sizing: border-box !important;
          }
          @media print {
            @page {
              size: A4 portrait;
              margin: 0;
            }
            html, body {
              width: 210mm;
              margin: 0 !important;
              padding: 0 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            img {
              max-width: 100% !important;
              object-fit: contain !important;
            }
            .page-break:not(:last-child) {
              page-break-after: always !important;
              break-after: page !important;
            }
            .background-decoration,
            .hero-background,
            .floating-shapes,
            .watermark,
            .no-print {
              display: none !important;
            }
          }
          body {
            margin: 0;
            padding: 0;
            background-color: #ffffff;
            font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
        </style>
      </head>
      <body>
        <div id="print-root"></div>
      </body>
    </html>
  `);
  printWindow.document.close();

  const printRoot = printWindow.document.getElementById("print-root");

  import("react-dom/client").then((ReactDOM) => {
    const root = ReactDOM.createRoot(printRoot);
    root.render(component);

    const waitForContentAndPrint = async () => {
      // Wait for React 18/19 createRoot async render to commit into printRoot
      for (let i = 0; i < 40; i++) {
        if (printRoot.childElementCount > 0) break;
        await new Promise((r) => setTimeout(r, 25));
      }

      try {
        if (printWindow.document.fonts && printWindow.document.fonts.ready) {
          await printWindow.document.fonts.ready;
        }

        const images = Array.from(printWindow.document.querySelectorAll("img"));
        await Promise.all(
          images.map((img) => {
            if (img.complete) return Promise.resolve();
            return new Promise((resolve) => {
              img.onload = resolve;
              img.onerror = resolve;
            });
          })
        );
      } catch (e) {
        console.warn("Pre-print asset loading warning:", e);
      }

      printWindow.requestAnimationFrame(() => {
        printWindow.requestAnimationFrame(() => {
          setTimeout(() => {
            printWindow.onafterprint = () => {
              try {
                printWindow.close();
              } catch {
                // ignore
              }
            };
            printWindow.focus();
            printWindow.print();
          }, 250);
        });
      });
    };

    if (printWindow.document.readyState === "complete") {
      waitForContentAndPrint();
    } else {
      printWindow.onload = waitForContentAndPrint;
    }
  });
};