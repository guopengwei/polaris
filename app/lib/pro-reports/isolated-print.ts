/** Print only the reviewed report text. No page or report markup is copied. */
export function printReviewedReport(
  source: Pick<HTMLElement, "innerText">,
  title: string,
  page: Document = document,
) {
  const frame = page.createElement("iframe");
  frame.title = title;
  frame.tabIndex = -1;
  frame.setAttribute("aria-hidden", "true");
  frame.setAttribute("sandbox", "allow-same-origin allow-modals");
  frame.style.cssText =
    "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  page.body.appendChild(frame);
  const printDocument = frame.contentDocument;
  const printWindow = frame.contentWindow;
  if (!printDocument?.body || !printWindow) {
    frame.remove();
    return false;
  }
  const heading = printDocument.createElement("h1");
  heading.textContent = title;
  const report = printDocument.createElement("pre");
  report.style.cssText =
    "font:12pt/1.55 system-ui,sans-serif;white-space:pre-wrap;overflow-wrap:anywhere;";
  report.textContent = source.innerText;
  printDocument.title = title;
  printDocument.body.replaceChildren(heading, report);
  const fallback = setTimeout(() => frame.remove(), 300_000);
  function cleanup() {
    clearTimeout(fallback);
    frame.remove();
  }
  printWindow.addEventListener("afterprint", cleanup, { once: true });
  try {
    printWindow.print();
    return true;
  } catch {
    cleanup();
    return false;
  }
}
