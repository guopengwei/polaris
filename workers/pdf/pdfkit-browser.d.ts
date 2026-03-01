declare module "@react-pdf/pdfkit/lib/pdfkit.browser.js" {
  const PDFDocument: new (options?: Record<string, unknown>) => unknown;
  export default PDFDocument;
}
