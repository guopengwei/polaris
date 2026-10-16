# MTB redesign local validation

Synthetic data only. No live patient records, Gemini requests, emails, or remote
migrations were used. Captured on October 15, 2026 (America/Los_Angeles).

The screenshots render the actual `MtbStructuredReport` component with the
application CSS, locale provider, and router. The fixture contains one
source-reported tier and one unclassified alteration. These are UI examples,
not clinical tier assignments. The Arabic screenshot uses localized controls
with mixed-script synthetic report content.

- [375 px patient](mtb-375.png)
- [768 px caregiver](mtb-768.png)
- [1024 px support](mtb-1024.png)
- [1440 px patient](mtb-1440.png)
- [Arabic, dark mode, reduced motion, 375 px](mtb-ar-dark-375.png)
- [Axe and overflow results](browser-checks.json)
- [Structured Markdown through production PDFKit](structured-report.pdf)

All five browser cases have zero axe violations and no horizontal overflow.
The evidence disclosure was focused and expanded with Enter. The two-page PDF
was rendered with Poppler and visually checked for readable tables, evidence,
review notices, and discussion items. `tests/mtb-result-pdf.test.ts` also checks
extracted text and page bounds.

The interactive fixture ran in a temporary Vite server, not an authenticated
end-to-end application session. Live generation and patient/caregiver/support
route checks require an authenticated session and configured provider access.

The later [production release receipt](../../docs/validation/mtb-structured-result-production-release-2026-10-16.md)
and [deployment evidence](deployment/) record the October 16 remote migrations,
flag activation, unauthenticated route checks, and scheduled execution checks.
Those operations are separate from the synthetic captures above. Authenticated
generation remains unverified; the release used remote secret-name inventory
instead of creating a local `.dev.vars` file.
