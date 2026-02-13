# TDD: Patient + Family UX Principles (Simple By Default)

| Status        | Implemented |
| :---          | :--- |
| **Author(s)** | Codex |
| **Created**   | 2026-01-19 |
| **Updated**   | 2026-02-13 |

## 1. Introduction
Patients/families reported Polaris felt "too professional" and not intuitive.
This document codifies the UX principles, terminology, and navigation model we
use to reduce cognitive load while keeping advanced tools available.

### 1.1 Goals
* Make the first session obvious: "What should I do next?"
* Use patient-friendly language by default; keep clinical detail one click away.
* Improve readability for stressed/older users (mobile-first).

### 1.2 Non-Goals
* Rewriting AI workers/prompts or changing clinical logic.
* Enforcing a strict reading-grade target in a single iteration.

## 2. Jobs To Be Done

### 2.1 Patients
1. Upload records and confirm they were processed.
2. Understand "what this means" and "what to do next" before a visit.
3. Track symptoms / tasks so nothing is forgotten.
4. Share updates with a care circle (family/caregivers).
5. Find research/trials when ready (optional/advanced).

### 2.2 Family / Caregivers
1. See the latest updates and what changed.
2. Help with paperwork/records and reminders/tasks.
3. Prepare questions and coordinate communication.

## 3. Principles (Patient-Facing)
* Simple by default: show fewer choices; offer advanced tools in one place.
* Plain language first: prefer verbs ("Upload records") and familiar words.
* Progressive disclosure: summary + next steps first; clinical details optional.
* **Touch-friendly design**: Ensure all interactive elements meet the 44px minimum touch target size for better accessibility on mobile devices.
* Calm visual tone: fewer badges/metrics, softer surfaces, less "dashboard".
* Safety language: avoid certainty; always frame as informational.

### 3.1 Copy Style Guide (Rules of Thumb)
* Avoid ALL CAPS for primary UI labels.
* Prefer action labels ("Upload records") over noun-y hubs ("Document hub").
* Define acronyms on first use (e.g., NCCN).
* Avoid medical certainty ("may", "could", "based on your records").
* Keep descriptions to 1-2 short sentences; avoid marketing tone.

## 4. Terminology Map (First-Pass)
These are the default patient labels. Clinical terms can appear as secondary
descriptions when helpful.

| Old / Clinical-ish | Patient-facing label |
|---|---|
| Document Hub | My records |
| Assistant Quick Take | Summary |
| Biomarkers | Lab results |
| Caregivers | Care circle |
| Guideline Interpretations | Care guidance |
| Deep Search | Research |
| Molecular Tumor Board | Genomics report help |
| R&D Contribution / Marketplace | Research contribution |

## 5. Navigation Model
* Core navigation (patient): Home, Assistant, My records, Tasks, Timeline, Lab
  results, Care circle
* Explore: one entry point for advanced/optional tools (care guidance, second
  opinion, research, trials, genomics report help, symptom notes, etc.)

## 6. Acceptance Checklist (Manual)
* New patient can find "Upload records" in < 10 seconds on mobile.
* New patient can find "Invite someone" in < 30 seconds.
* All interactive elements meet the 44px minimum touch target size.
* "Explore" is reachable from sidebar and bottom nav, and each item explains
  what it is and when to use it.
* AI-heavy pages lead with a plain-language summary and next steps, with
  clinical details collapsed/secondary.

## 7. Feedback Themes (Initial Draft)
These themes are a synthesized baseline to guide UX changes. Replace or
refine with actual support tickets, call notes, and product feedback when
available (no PHI).

1. Overwhelming first screen; too many choices. Who: patient. Frequency: high.
   Quotes: "I do not know where to start." "Feels like a staff dashboard."
2. Tone feels too clinical or professional. Who: patient. Frequency: high.
   Quotes: "This feels like it is for doctors, not me."
3. No clear next step after sign-in. Who: patient. Frequency: high.
   Quotes: "What am I supposed to do next?"
4. Upload status is unclear. Who: patient. Frequency: medium.
   Quotes: "Did my records actually go through?"
5. AI results are dense; summary not obvious. Who: patient. Frequency: high.
   Quotes: "I need the plain language version first."
6. Medical terms are confusing. Who: patient. Frequency: high.
   Quotes: "What does biomarkers or guideline interpretation mean?"
7. Advanced tools are unclear or intimidating. Who: patient. Frequency: medium.
   Quotes: "I am afraid to click the wrong thing."
8. Navigation feels inconsistent between pages. Who: patient. Frequency: medium.
   Quotes: "I cannot find the same thing twice."
9. Text is small or too compact on mobile. Who: patient. Frequency: medium.
   Quotes: "I have to zoom in to read this."
10. Inviting family or caregivers is hard to find. Who: family/caregivers.
    Frequency: medium. Quotes: "How do I add someone to help me?"
11. Hard to see what changed since last visit. Who: family/caregivers.
    Frequency: high. Quotes: "What is new since last time?"
12. Preparing for appointments is hard. Who: family/caregivers.
    Frequency: medium. Quotes: "I need a quick checklist for the visit."
13. Printing or sharing summaries is unclear. Who: family/caregivers.
    Frequency: medium. Quotes: "Where do I get a printable summary?"
14. Update notifications are inconsistent. Who: family/caregivers.
    Frequency: low. Quotes: "I did not notice anything changed."
