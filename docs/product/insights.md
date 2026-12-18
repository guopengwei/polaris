# Guideline analysis in NeoPolaris

In the patient’s **Insights** tab, use **Guideline analysis** to compare
excerpts with a versioned NCCN reference and prepare questions for a visit.
The private site is for sample records. No clinical service monitors the
results. Review them with a qualified clinician before making care decisions.

## Review records

1. In **Records**, check the date and selected text for each report.
   **Auto-selected** means Polaris chose the excerpt. Confirming the text
   does not establish the accuracy of a medical finding. Undated records
   and text outside the selected excerpts are excluded.
2. Open **Insights**. Choose the guideline you want to review. When the
   condition saved in Records matches a title or alias, Polaris suggests a
   reference. Choosing another title here leaves the condition unchanged.
3. Select **Review records**. Check the edition, number of excerpts and
   excluded records. Select a topic to see dates, source attribution and
   the relevant English guideline section. **View source** opens the
   corresponding review in Records.
4. Choose **Save question to Care Plan** for any question you want to keep.
   This saves the question alone. Sharing it with Circle is a separate action.

The review covers diagnosis and workup, staging and risk, biomarkers,
treatment options, supportive care and follow-up where the reference
contains those topics. **Mentioned** indicates a keyword match, including
negative or pending results. For example, “HER2 testing pending” mentions
a biomarker without establishing the result. **To clarify** means the
keyword search found no match in the selected excerpts. The information
may be elsewhere in the record. Counts do not measure quality of care.

## Optional comparison with Gemini

In private production mode, expand **Compare with Gemini**. Review and
select up to eight sample excerpts free of identifying details. Only
**Send selected excerpts to Gemini** sends the selected text and guideline
to Google for this comparison. Reviewing records alone makes no provider
request. Visit questions and comparisons share a six-request limit per
patient per minute.

For each discussion point, compare the highlighted record text, English
guideline passage and suggested question. The server checks both quotes
against their sources, including the specific section and guideline edition.
These checks cannot establish whether the interpretation is correct or
whether the guideline applies. Refresh Insights if the sources changed.
If no comparison is available, the topic review remains usable.

## Privacy and scope

Both views are temporary and patient-only. A change to the Patient Snapshot
clears the review. The comparison uses no guide credits, requires no Care
Guide and does not become part of shared guides, translations or PDFs.
It does not issue an adherence score or prescribe a treatment plan.
The [Care Guide](../operations/care-space-local.md) remains a separate
collection of excerpts.

See the [review service](../../app/lib/v2/guideline-review.server.ts),
[reference catalog](../../config/NCCN), [source checks](../../tests/guideline-review.test.ts)
and [patient interaction tests](../../tests/guideline-review-ui.test.tsx).
