# Product Requirements Document (PRD): Polaris

## 1. Product Overview
Polaris is a comprehensive healthcare platform designed to assist patients, caregivers, and medical professionals in navigating complex oncology and medical data. By leveraging advanced AI models (Google Gemini) and processing medical documents, the application provides personalized clinical insights, clinical trial matching, treatment guideline analysis, and molecular tumor board evaluations.

## 2. Target Audience
- **Patients:** Individuals seeking to understand their medical documents, find clinical trials, and receive second opinions.
- **Caregivers (Proxy Users):** Family members or professional caregivers managing healthcare data and navigating treatment options on behalf of patients.
- **Medical Professionals:** Clinicians reviewing structured data, guideline analyses, and Molecular Tumor Board recommendations.
- **Administrators:** System admins managing users, audits, billing, and platform configurations.

## 3. Core Features & Clinical Intelligence

### 3.1 Authentication & User Management
- Support for multiple roles (Patient, Caregiver, Admin, Professional).
- Proxy Patient management allowing caregivers to manage records for dependents.
- Managed patient document upload links to allow external, unauthenticated uploads directly to a patient's profile.

### 3.2 Medical Document Processing & Insights
- Uploading and processing of medical documents and reports.
- Automated OCR and structured data extraction.
- AI-driven Document Assistant to query and summarize medical histories.

### 3.3 Core Clinical Intelligence Engine
Polaris employs a multi-agent AI architecture to extract, synthesize, and recommend clinical actions based on patient data. This engine is broken down into several specialized modules:

#### A. Advanced Clinical Trial Matching
- **Semantic Term Extraction:** The system uses Gemini (e.g., `gemini-3-flash-preview`) to extract structured search terms from the patient's medical summary, including specific primary conditions, cancer subtypes, biomarkers, mutations, variants, and staging.
- **Exclusion & Conflict Detection:** Automatically identifies terms that make a trial irrelevant (e.g., if a patient has "Extrahepatic" disease, "Intrahepatic" is a negative keyword; checking organ function conflicts).
- **Heuristic Scoring & Signal Generation:** A multi-tier matching algorithm evaluates trials and assigns a "Disease Match Factor." It generates specific match signals (e.g., `Biomarker: BRAF`, `Mutation: V600E`, `Matches cancer subtype: Non-Small Cell Lung Cancer`) and scores geographic relevance by `city`, `region`, or `country`.

#### B. NCCN Guideline Analysis
- **Standardized Guideline Mapping:** Evaluates patient data against standardized care guidelines (like NCCN).
- **Alias Resolution:** The AI understands common legacy names and clinical abbreviations, mapping complex diagnoses to the most current, standard guideline packages.
- **Primary Site Prioritization:** In cases of multi-organ involvement (e.g., adenocarcinoma of pancreas/stomach/duodenum), the intelligence identifies the primary site to rank guidelines correctly.
- **Confidence Scoring:** Outputs the most relevant guidelines alongside a structured rationale citing specific patient facts and a calculated confidence score (0.0 to 1.0).

#### C. Molecular Tumor Board (MTB) Synthesis
- **Two-Pass AI Architecture:** The MTB module executes a sophisticated pipeline against pathology and genomics reports.
  - *Pass 1 (Extraction):* Pulls highly structured genomic and molecular data (mutations, pathways, fusions).
  - *Pass 2 (Synthesis):* Generates a comprehensive, simulated tumor board review integrating the extracted data.
- **Quality Correction & Iteration:** Features built-in AI reflection, utilizing a correction prompt to autonomously review and fix formatting, ensure citations are preserved, and guarantee clinical accuracy.
- **Medical Translation:** High-fidelity translation of the final report into the user's preferred language, strictly preserving English medical terminology (drug names, gene symbols, trial identifiers) and markdown citation markers.

#### D. Deep Search Grounding
- Uses advanced grounding techniques with Gemini to cross-reference patient histories against specific queries, generating deeply contextualized "Explore" reports and answering complex clinical inquiries.

### 3.4 Billing and Monetization
- Integration with Stripe for checkouts, subscriptions, and usage-based billing.
- Credit system for caregivers and professionals to run expensive AI analyses.
- Professional caregiver membership options.

### 3.5 Export and PDF Reporting
- Generating customized PDF reports for trial matches, second opinions, and guideline analyses.
- Automated email delivery of generated reports.
- Support for multilingual report generation.

## 4. Non-Functional Requirements
- **Security & Privacy:** Full compliance with healthcare data protection standards (HIPAA context). PHI anonymization during document processing.
- **Performance:** Asynchronous processing of long-running AI jobs via message queues. Real-time polling for job status updates.
- **Scalability:** Microservices architecture leveraging serverless edge computing (Cloudflare Workers) to handle document ingestion, processing, and AI inference independently.
- **Internationalization (i18n):** Deep platform integration ensuring UI and highly specialized medical AI outputs are available in the user's preferred language.
