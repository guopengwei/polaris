# Product Requirements Document: Polaris Web Platform

## 1.0 Introduction

Polaris is a web-based platform designed to empower patients, caregivers, and healthcare professionals with tools to manage and understand health data. The platform provides a secure and user-friendly environment for patients to track their health, invite caregivers, and explore personalized insights. For caregivers, Polaris offers secure access to patient health data (with permission), real-time messaging, and role-aware AI assistance to support care coordination.

The platform is built on a modern, serverless architecture using Cloudflare Workers for the backend and React Router for the frontend. This ensures a fast, scalable, and reliable experience for all users.

### Recent Updates (November 2025)

**Caregiver-First Model**: Polaris has transitioned from a clinician-centric model to a caregiver-first approach that empowers family members, friends, and support networks to participate in patient care:

- **Patient-Caregiver Relationships**: Email-based invitation system with acceptance workflow
- **Secure Messaging**: Real-time communication between patients and caregivers with dual read tracking
- **Role-Aware AI Assistant**: Specialized prompts and personas for patients vs. caregivers
- **Access Control**: Comprehensive authorization guards ensuring caregivers only access permitted data

## 2.0 Goals and Objectives

The primary goals of the Polaris Web Platform are to:

*   **Improve Patient Engagement:** Provide patients with the tools and information they need to take an active role in their health.
*   **Empower Caregiver Participation:** Enable family members and friends to support patient care through secure data access and communication.
*   **Enhance Care Coordination:** Facilitate seamless communication and data sharing between patients, caregivers, and healthcare professionals.
*   **Streamline Clinical Workflows:** Offer healthcare professionals a centralized platform to manage patient data, access clinical resources, and collaborate with peers.
*   **Leverage Data for Insights:** Utilize patient-provided and clinical data to generate personalized insights and recommendations.
*   **Ensure Data Security and Privacy:** Maintain the highest standards of data security and privacy for all users, with granular access controls.

## 3.0 Target Audience

The Polaris Web Platform is designed for three primary user groups:

*   **Patients:** Individuals who want to track their health, manage their medical records, invite caregivers, and engage with their healthcare providers.
*   **Caregivers:** Family members, friends, or support persons who have been granted access by a patient to monitor health data, coordinate care, and communicate securely.
*   **Healthcare Professionals:** Doctors, nurses, researchers, and support staff who need a comprehensive platform to manage patient care, conduct research, and collaborate with care teams.

## 4.0 Features

### 4.1 Patient-Facing Features

*   **Dashboard:** A personalized dashboard that provides an overview of the patient's health status, upcoming appointments, and recent activity.
*   **Timeline:** A chronological view of the patient's health journey, including appointments, medications, and self-reported data.
*   **Documents:** A secure repository for patients to upload and manage their medical documents.
*   **Self-Reports:** A tool for patients to self-report symptoms, side effects, and other relevant health information.
*   **Biomarkers:** A feature to track and visualize key biomarkers over time.
*   **Clinical Trials:** Information about relevant clinical trials that the patient may be eligible for.
*   **Caregiver Management:** Invite family members or friends as caregivers, manage access permissions, and view relationship status (pending, accepted, revoked).
*   **Secure Messaging:** Real-time messaging with caregivers, including read receipts and message threading.
*   **Share Rooms:** A secure way for patients to share their health data with research teams and support staff.
*   **AI Assistant:** A chat-based assistant with empathetic persona to answer patient questions and provide guidance.
*   **Settings:** A page for patients to manage their account settings, including their profile, notification preferences, and connected devices.

### 4.2 Caregiver-Facing Features

*   **Dashboard:** A caregiver-specific dashboard showing all patients who have granted access, with status indicators and recent activity.
*   **My Patients:** A list of all patients the caregiver has access to, with relationship context (spouse, family, friend) and invitation status.
*   **Patient Health Overview:** Access to patient's timeline, documents, self-reports, and biomarkers (with patient permission).
*   **Secure Messaging:** Real-time messaging with patients, including read receipts and message history.
*   **AI Assistant:** A chat-based assistant with professional, data-driven persona to help caregivers monitor patient status and coordinate care.

### 4.3 Healthcare Professional Features

*   **Dashboard:** A comprehensive dashboard that provides an overview of the professional's patient population, including alerts and notifications for patients who require attention.
*   **Patient List:** A list of all patients under the professional's care, with the ability to search, filter, and sort.
*   **Patient-Specific Dashboard:** A detailed view of a single patient's health data, including their timeline, documents, self-reports, and biomarkers.
*   **Guidelines:** Access to a library of clinical guidelines and best practices.
*   **Data Marketplace:** A platform for professionals to access and contribute to a repository of anonymized patient data for research purposes.
*   **Share Rooms:** A secure way for healthcare professionals to collaborate with other team members and share patient data.
*   **AI Assistant:** A chat-based assistant to help with clinical decision-making and administrative tasks.

### 4.4 Administrative Features

*   **User Management:** A tool for administrators to manage users and their roles (patient, caregiver, admin).
*   **Relationship Management:** Monitor and manage patient-caregiver relationships, including access revocation if needed.
*   **System Monitoring:** A dashboard to monitor the health and performance of the platform.
*   **Content Management:** A tool for administrators to manage the content of the platform, including clinical guidelines and educational materials.
*   **Analytics:** Track platform usage metrics, including invitation conversion rates, messaging volume, and feature adoption.

## 5.0 Architecture Overview

The Polaris Web Platform is built on a serverless architecture using Cloudflare Workers.

*   **Frontend:** The frontend is a single-page application built with React and React Router. It is served from Cloudflare Workers.
*   **Backend:** The backend is a set of Cloudflare Workers that provide a GraphQL API for the frontend. The API is backed by a D1 database.
*   **Database:** The database is a D1 database, which is a serverless SQL database from Cloudflare. Drizzle ORM is used to interact with the database.
  *   **Key Tables**: `user` (with patient/caregiver/admin roles), `patient_caregivers` (relationships), `message_threads`, `messages`
*   **Authentication:** Authentication is handled by a dedicated Cloudflare Worker using the `better-auth` library.
*   **Authorization:** Role-based access control with TypeScript assertion functions to verify caregiver-patient relationships.
*   **Workers:** The platform uses a multi-worker setup to handle different tasks, including notifications, payments, and analytics.

### Data Security & Privacy

*   **Granular Access Control:** Caregivers only access data from patients who have explicitly invited them.
*   **Relationship Status Tracking:** Invitations can be pending, accepted, or revoked at any time.
*   **Audit Trail:** Soft deletes and metadata tracking for compliance (HIPAA/SOC2 readiness).
*   **Message Privacy:** Secure messaging with end-to-end encryption potential, dual read receipts, and content validation.

## 6.0 Future Considerations

### Near-Term Enhancements
*   **Message Attachments:** File upload/download for sharing test results and images in conversations.
*   **Real-Time Messaging:** WebSockets or Server-Sent Events for instant message delivery without page refresh.
*   **Push Notifications:** Alert caregivers and patients of new messages, status changes, and important updates.
*   **Message Search:** Full-text search across conversation history.
*   **Multi-Caregiver Groups:** Enable group conversations with multiple caregivers.

### Long-Term Vision
*   **Mobile App:** Native mobile app for iOS and Android to provide a more convenient experience for patients and caregivers on the go.
*   **Wearable Device Integration:** Integration with popular wearable devices to automatically collect health data that caregivers can monitor.
*   **Telehealth:** Video consultations between patients, caregivers, and healthcare professionals.
*   **Advanced Analytics:** Machine learning models for predictive insights that alert caregivers to potential issues.
*   **Caregiver Analytics Dashboard:** Trends in patient health metrics, medication adherence, and symptom patterns.
*   **Voice Messaging:** Audio messages for easier communication.
*   **Translation Services:** Auto-translate messages for multilingual patient-caregiver relationships.
