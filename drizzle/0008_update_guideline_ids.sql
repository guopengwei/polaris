-- Align guideline IDs with config/NCCN markdown filenames

UPDATE `guideline_analysis_runs`
SET `guideline_id` = CASE `guideline_id`
  WHEN 'Acute Lymphoblastic Leukemia' THEN 'Acute Lymphoblastic Leukemia in Adult'
  WHEN 'Brain Cancer - Glioma' THEN 'Brain Cancer Glioma'
  WHEN 'Ductal Carcinoma In Situ' THEN 'Breast Cancer Ductal Carcinoma In Situ'
  WHEN 'Inflammatory Breast Cancer' THEN 'Breast Cancer Inflammatory Breast Cancer'
  WHEN 'Invasive Breast Cancer' THEN 'Breast Cancer Invasive Breast Cancer'
  WHEN 'Metastatic Breast Cancer' THEN 'Breast Cancer Metastatic Breast Cancer'
  WHEN 'Diffuse Large B-Cell Lymphoma (DLBCL)' THEN 'Diffuse Large B-Cell Lymphomas'
  WHEN 'Kidney Cancer 2025' THEN 'Kidney Cancer'
  WHEN 'Myelodysplastic Syndromes (MDS)' THEN 'Myelodysplastic Syndromes'
  WHEN 'Early and Locally Advanced Non-Small Cell Lung Cancer'
    THEN 'Non-Small Cell Lung Cancer - Early and Locally Advanced'
  WHEN 'Metastatic Non-Small Cell Lung Cancer'
    THEN 'Non-Small Cell Lung Cancer - Metastatic'
  WHEN 'Advanced-Stage Prostate Cancer' THEN 'Prostate Cancer: Advanced Stage'
  WHEN 'Early-Stage Prostate Cancer' THEN 'Prostate Cancer: Early Stage'
  ELSE `guideline_id`
END
WHERE `guideline_id` IN (
  'Acute Lymphoblastic Leukemia',
  'Brain Cancer - Glioma',
  'Ductal Carcinoma In Situ',
  'Inflammatory Breast Cancer',
  'Invasive Breast Cancer',
  'Metastatic Breast Cancer',
  'Diffuse Large B-Cell Lymphoma (DLBCL)',
  'Kidney Cancer 2025',
  'Myelodysplastic Syndromes (MDS)',
  'Early and Locally Advanced Non-Small Cell Lung Cancer',
  'Metastatic Non-Small Cell Lung Cancer',
  'Advanced-Stage Prostate Cancer',
  'Early-Stage Prostate Cancer'
);

UPDATE `second_opinion_reports`
SET `guideline_id` = CASE `guideline_id`
  WHEN 'Acute Lymphoblastic Leukemia' THEN 'Acute Lymphoblastic Leukemia in Adult'
  WHEN 'Brain Cancer - Glioma' THEN 'Brain Cancer Glioma'
  WHEN 'Ductal Carcinoma In Situ' THEN 'Breast Cancer Ductal Carcinoma In Situ'
  WHEN 'Inflammatory Breast Cancer' THEN 'Breast Cancer Inflammatory Breast Cancer'
  WHEN 'Invasive Breast Cancer' THEN 'Breast Cancer Invasive Breast Cancer'
  WHEN 'Metastatic Breast Cancer' THEN 'Breast Cancer Metastatic Breast Cancer'
  WHEN 'Diffuse Large B-Cell Lymphoma (DLBCL)' THEN 'Diffuse Large B-Cell Lymphomas'
  WHEN 'Kidney Cancer 2025' THEN 'Kidney Cancer'
  WHEN 'Myelodysplastic Syndromes (MDS)' THEN 'Myelodysplastic Syndromes'
  WHEN 'Early and Locally Advanced Non-Small Cell Lung Cancer'
    THEN 'Non-Small Cell Lung Cancer - Early and Locally Advanced'
  WHEN 'Metastatic Non-Small Cell Lung Cancer'
    THEN 'Non-Small Cell Lung Cancer - Metastatic'
  WHEN 'Advanced-Stage Prostate Cancer' THEN 'Prostate Cancer: Advanced Stage'
  WHEN 'Early-Stage Prostate Cancer' THEN 'Prostate Cancer: Early Stage'
  ELSE `guideline_id`
END
WHERE `guideline_id` IN (
  'Acute Lymphoblastic Leukemia',
  'Brain Cancer - Glioma',
  'Ductal Carcinoma In Situ',
  'Inflammatory Breast Cancer',
  'Invasive Breast Cancer',
  'Metastatic Breast Cancer',
  'Diffuse Large B-Cell Lymphoma (DLBCL)',
  'Kidney Cancer 2025',
  'Myelodysplastic Syndromes (MDS)',
  'Early and Locally Advanced Non-Small Cell Lung Cancer',
  'Metastatic Non-Small Cell Lung Cancer',
  'Advanced-Stage Prostate Cancer',
  'Early-Stage Prostate Cancer'
);

UPDATE `guideline_jobs`
SET `guideline_id` = CASE `guideline_id`
  WHEN 'Acute Lymphoblastic Leukemia' THEN 'Acute Lymphoblastic Leukemia in Adult'
  WHEN 'Brain Cancer - Glioma' THEN 'Brain Cancer Glioma'
  WHEN 'Ductal Carcinoma In Situ' THEN 'Breast Cancer Ductal Carcinoma In Situ'
  WHEN 'Inflammatory Breast Cancer' THEN 'Breast Cancer Inflammatory Breast Cancer'
  WHEN 'Invasive Breast Cancer' THEN 'Breast Cancer Invasive Breast Cancer'
  WHEN 'Metastatic Breast Cancer' THEN 'Breast Cancer Metastatic Breast Cancer'
  WHEN 'Diffuse Large B-Cell Lymphoma (DLBCL)' THEN 'Diffuse Large B-Cell Lymphomas'
  WHEN 'Kidney Cancer 2025' THEN 'Kidney Cancer'
  WHEN 'Myelodysplastic Syndromes (MDS)' THEN 'Myelodysplastic Syndromes'
  WHEN 'Early and Locally Advanced Non-Small Cell Lung Cancer'
    THEN 'Non-Small Cell Lung Cancer - Early and Locally Advanced'
  WHEN 'Metastatic Non-Small Cell Lung Cancer'
    THEN 'Non-Small Cell Lung Cancer - Metastatic'
  WHEN 'Advanced-Stage Prostate Cancer' THEN 'Prostate Cancer: Advanced Stage'
  WHEN 'Early-Stage Prostate Cancer' THEN 'Prostate Cancer: Early Stage'
  ELSE `guideline_id`
END
WHERE `guideline_id` IN (
  'Acute Lymphoblastic Leukemia',
  'Brain Cancer - Glioma',
  'Ductal Carcinoma In Situ',
  'Inflammatory Breast Cancer',
  'Invasive Breast Cancer',
  'Metastatic Breast Cancer',
  'Diffuse Large B-Cell Lymphoma (DLBCL)',
  'Kidney Cancer 2025',
  'Myelodysplastic Syndromes (MDS)',
  'Early and Locally Advanced Non-Small Cell Lung Cancer',
  'Metastatic Non-Small Cell Lung Cancer',
  'Advanced-Stage Prostate Cancer',
  'Early-Stage Prostate Cancer'
);

UPDATE `user_guideline_selections`
SET `selected_guideline_id` = CASE `selected_guideline_id`
  WHEN 'Acute Lymphoblastic Leukemia' THEN 'Acute Lymphoblastic Leukemia in Adult'
  WHEN 'Brain Cancer - Glioma' THEN 'Brain Cancer Glioma'
  WHEN 'Ductal Carcinoma In Situ' THEN 'Breast Cancer Ductal Carcinoma In Situ'
  WHEN 'Inflammatory Breast Cancer' THEN 'Breast Cancer Inflammatory Breast Cancer'
  WHEN 'Invasive Breast Cancer' THEN 'Breast Cancer Invasive Breast Cancer'
  WHEN 'Metastatic Breast Cancer' THEN 'Breast Cancer Metastatic Breast Cancer'
  WHEN 'Diffuse Large B-Cell Lymphoma (DLBCL)' THEN 'Diffuse Large B-Cell Lymphomas'
  WHEN 'Kidney Cancer 2025' THEN 'Kidney Cancer'
  WHEN 'Myelodysplastic Syndromes (MDS)' THEN 'Myelodysplastic Syndromes'
  WHEN 'Early and Locally Advanced Non-Small Cell Lung Cancer'
    THEN 'Non-Small Cell Lung Cancer - Early and Locally Advanced'
  WHEN 'Metastatic Non-Small Cell Lung Cancer'
    THEN 'Non-Small Cell Lung Cancer - Metastatic'
  WHEN 'Advanced-Stage Prostate Cancer' THEN 'Prostate Cancer: Advanced Stage'
  WHEN 'Early-Stage Prostate Cancer' THEN 'Prostate Cancer: Early Stage'
  ELSE `selected_guideline_id`
END
WHERE `selected_guideline_id` IN (
  'Acute Lymphoblastic Leukemia',
  'Brain Cancer - Glioma',
  'Ductal Carcinoma In Situ',
  'Inflammatory Breast Cancer',
  'Invasive Breast Cancer',
  'Metastatic Breast Cancer',
  'Diffuse Large B-Cell Lymphoma (DLBCL)',
  'Kidney Cancer 2025',
  'Myelodysplastic Syndromes (MDS)',
  'Early and Locally Advanced Non-Small Cell Lung Cancer',
  'Metastatic Non-Small Cell Lung Cancer',
  'Advanced-Stage Prostate Cancer',
  'Early-Stage Prostate Cancer'
);
