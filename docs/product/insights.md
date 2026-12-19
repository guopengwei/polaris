# Patient records and Insights in NeoPolaris

Use **sample records only**, without personal identifiers. Labs, Timeline,
saved searches and Record Assistant are private to the active patient. They
do not become part of a Care Guide, shared copy, PDF or assigned review.
Nobody monitors these tools.

## Review an excerpt in Records

Check the exact accepted text and its report or exam date. An automatic
selection may omit relevant lines. Open the record to correct or withdraw
it. Only accepted selections in the current Patient Snapshot can contribute
findings. A new decision replaces the old evidence even if the words match.
A separate record can leave existing lab and event evidence intact.

Opening Records or Labs parses supported printed lines locally on the
server. **Extract labs & events** is optional in private production. Review
the text before sending it to Google Gemini. For a batch, check each
selection first. The app sends them one at a time. Cancel stops remaining
requests. A successful run replaces the previous AI findings for that
decision, including when it finds nothing. Check the saved state before
retrying if a response is interrupted. Some formats cannot be verified
and may have no results. A matching quote does not verify an interpretation.

## Labs

Add a manual reading with its observation date, name and result. Include a
unit for numbers and, if available, the printed reference limits. Removing
a manual reading hides it while retaining the row until case erasure.
Follow a record link to change a record-derived reading.

The observation date comes from the row. The report date provides context
only. Source flags and range checks are separate. **Not assessed** does not
mean normal. A line needs two distinct dated point measurements with the
same test, panel and exact unit. Polaris does not convert units. Bounds,
uncertain findings, qualitative results and undated results remain in the
table. Conflicting values on one day hide the line. The shaded area requires
a common complete reference interval.

## Timeline

Review current records, extracted events, Care Plan entries and manual
milestones. A record uses its accepted date. An event without a supported
date stays in **Date unknown**. A visit or dose uses its saved time zone.
Rescheduling replaces the old entry. The lookback includes the local day
and excludes future and undated entries. Print and CSV use the displayed
order and filters. Keep downloaded and printed copies safe. Later edits
or erasure cannot recall them.

## Clinical Trials

Review the exact search terms before sending them to ClinicalTrials.gov.
The vocabulary is limited. A suggested term can come from a negative or
pending finding. Even these terms can disclose sensitive information.
Search works without records and saves one page of up to 12 studies.
The count covers only that page. Opening a saved search makes no external
request. Follow the registry link to check current details.

When criteria are available, separately choose up to eight excerpts and
review what Gemini will receive. Check the criterion and patient quotes
together. A missing mention cannot establish exclusion. The comparison
is for discussion and does not determine eligibility, rank studies or
establish that a site is open. A new comparison replaces the previous
one for that study.

## Record Assistant

Start a private conversation with one to eight excerpts. Creating the
thread sends nothing to Google. For each ordinary message, review the
outgoing text, excerpts and up to ten previous non-urgent exchanges.
The oldest pairs drop out first to fit the 64 KiB context limit.
Check the linked evidence. The assistant may have too little information.
Recognized urgent text displays the built-in help immediately. An urgent
turn can be saved without contacting Google and stays out of later requests.

A changed snapshot hides old study results, comparisons and conversation
content. Start a new search or conversation. Delete a thread from saved
conversations to remove its messages, including hidden ones. Saving a
suggested question to Care Plan copies only that question. It stays there
after deletion and requires a separate action to share.

## External requests

Only private production enables live requests. Google and the registry
have separate consent controls. Extraction, comparisons, Record Assistant,
Visit Questions and guideline discussion share six Gemini requests per
patient per minute. Photo transcription has its own flow. These features
use no Care Guide credits. Local and staging checks use synthetic data.

## Guideline analysis in NeoPolaris

In the patient’s **Insights** tab, use **Guideline analysis** to compare
excerpts with a versioned NCCN reference and prepare questions for a visit.
The private site is for sample records. No clinical service monitors the
results. Review them with a qualified clinician before making care decisions.

### Review records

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

### Optional comparison with Gemini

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

### Privacy and scope

Both views are temporary and patient-only. A change to the Patient Snapshot
clears the review. The comparison uses no guide credits, requires no Care
Guide and does not become part of shared guides, translations or PDFs.
It does not issue an adherence score or prescribe a treatment plan.
The [Care Guide](../operations/care-space-local.md) remains a separate
collection of excerpts.

See the [review service](../../app/lib/v2/guideline-review.server.ts),
[reference catalog](../../config/NCCN), [source checks](../../tests/guideline-review.test.ts)
and [patient interaction tests](../../tests/guideline-review-ui.test.tsx).
