# Define implementation acceptance and migration boundaries

Type: grilling
Status: resolved
Blocked by: 04, 05, 06, 07

## Question

What component ownership, route migration order, compatibility seam,
localization scope, regression matrix, visual QA matrix, staging evidence, and
rollback boundary make the approved redesign implementation-ready without
changing the assessment engine or activating production automatically?

## Answer

The delivery uses one shared component and normalized adapter seam across the
patient, managed-patient, support, and deep-link surfaces. An exact-string flag
is enabled only in staging; production defaults false. Acceptance includes the
full repository gates, D1 migration proof, role and state tests, responsive and
theme browser evidence, print/PDF inspection, immutable staging versions, an
atomic rerun, and a flag-only presentation rollback. Production activation
remains a separate approval.
