# Biomarker Unit Standardization

## Overview

The Polaris platform now automatically converts biomarker values from various lab units to international standard units (SI units where applicable). This ensures consistency across different lab reports and enables accurate trend analysis and flagging.

## How It Works

### 1. Automatic Conversion During Extraction

When documents are processed, the extraction pipeline (`document-structured-data.server.ts`) automatically:
- Detects the biomarker name and unit from the lab report
- Checks if a conversion rule exists for that biomarker/unit combination
- Converts the value to the standard unit
- Adjusts reference ranges to match the standard unit
- Flags the result if it falls outside *either* of the reference bounds (minimum or maximum)
- Stores the standardized value and flagging status in the database

### 2. Automatic Conversion During Manual Entry

When users manually enter biomarker readings (`patient-dashboard.server.ts`):
- The same standardization logic applies
- Values are converted before storage
- Reference ranges are adjusted automatically

## Supported Conversions

### Metabolic Markers
- **Glucose**: mg/dL → mmol/L (×0.0555)
- **Cholesterol** (Total, LDL, HDL): mg/dL → mmol/L (×0.0259)
- **Triglycerides**: mg/dL → mmol/L (×0.0113)
- **Creatinine**: mg/dL → µmol/L (×88.4)
- **BUN/Urea**: mg/dL → mmol/L (×0.357)
- **Bilirubin**: mg/dL → µmol/L (×17.1)
- **Calcium**: mg/dL → mmol/L (×0.25)

### Hematology
- **Hemoglobin**: g/dL → g/L (×10)
- **Albumin**: g/dL → g/L (×10)
- **Total Protein**: g/dL → g/L (×10)

### Tumor Markers
- **PSA, CEA, AFP**: µg/L → ng/mL (1:1, unit normalization)
- **CA 19-9, CA 125**: kU/L → U/mL (1:1, unit normalization)

## Standard Reference Ranges

When a conversion is applied, the system uses standardized reference ranges:

| Biomarker | Standard Unit | Reference Range |
|-----------|---------------|-----------------|
| Glucose | mmol/L | 3.9 - 5.6 |
| Cholesterol | mmol/L | 0 - 5.2 |
| LDL | mmol/L | 0 - 3.4 |
| HDL | mmol/L | > 1.0 |
| Triglycerides | mmol/L | 0 - 1.7 |
| Creatinine | µmol/L | 62 - 106 |
| BUN | mmol/L | 2.5 - 7.1 |
| Bilirubin | µmol/L | 0 - 21 |
| Calcium | mmol/L | 2.2 - 2.6 |
| Hemoglobin | g/L | 130 - 170 |
| Albumin | g/L | 35 - 50 |
| Total Protein | g/L | 60 - 80 |

## Example Conversions

### Example 1: Glucose
**Input**: 100 mg/dL
**Output**: 5.55 mmol/L
**Reference Range**: 3.9 - 5.6 mmol/L (converted from 70-100 mg/dL)

### Example 2: Cholesterol
**Input**: 200 mg/dL
**Output**: 5.18 mmol/L
**Reference Range**: 0 - 5.2 mmol/L (converted from 0-200 mg/dL)

### Example 3: CA 19-9
**Input**: 45 kU/L
**Output**: 45 U/mL
**Reference Range**: 0 - 37 U/mL (standard)

## Implementation Details

### Core Function: `standardizeBiomarker()`

Located in `app/lib/clinical/unit-conversion.ts`, this function:

```typescript
export function standardizeBiomarker(
  biomarkerName: string,
  value: number,
  unit: string,
  referenceMin: number | null,
  referenceMax: number | null,
): StandardizedBiomarker
```

**Returns**:
- `value`: Converted value in standard unit
- `unit`: Standard unit
- `referenceMin`, `referenceMax`: Adjusted reference ranges
- `wasConverted`: Boolean indicating if conversion was applied
- `originalValue`, `originalUnit`: Original values (if converted)

### Integration Points

1. **Document Extraction** (`document-structured-data.server.ts:97-165`)
   - Applied to all numeric biomarkers extracted from documents
   - Preserves original values in metadata (future enhancement)

2. **Manual Entry** (`patient-dashboard.server.ts:626-728`)
   - Applied to `createBiomarkerReading()`
   - Applied to `updateBiomarkerReading()`

3. **Qualitative Biomarkers**
   - No conversion applied (IHC, genetic markers)
   - Stored as-is with original units

## Adding New Conversions

To add a new biomarker conversion, edit `app/lib/clinical/unit-conversion.ts`:

1. Add conversion rule to `UNIT_CONVERSIONS`:
```typescript
"BIOMARKER_NAME:SOURCE_UNIT": {
  standardUnit: "TARGET_UNIT",
  conversionFactor: MULTIPLIER
}
```

2. Add standard reference range to `STANDARD_REFERENCE_RANGES`:
```typescript
"BIOMARKER_NAME": {
  min: MIN_VALUE,
  max: MAX_VALUE,
  unit: "STANDARD_UNIT"
}
```

## Benefits

1. **Consistency**: All biomarker values stored in standard units
2. **Accurate Trends**: Comparing values across different labs is now reliable
3. **Correct Flagging**: Reference ranges automatically adjusted for standard units
4. **International Compatibility**: SI units are recognized globally
5. **Transparent**: Original values can be preserved for audit trails (future enhancement)

## Future Enhancements

1. Store original values in metadata for audit trails
2. Add more biomarker conversions (expand coverage)
3. Support lab-specific reference ranges with automatic conversion
4. Display both original and standardized values in UI (user preference)
5. Add conversion history tracking for compliance
