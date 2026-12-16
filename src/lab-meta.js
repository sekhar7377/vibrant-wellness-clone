// What a lab prints beside each test: the sample it was run on, the method, and, for some
// tests, the reference text exactly as an Indian lab report prints it. Also the clinical
// guideline categories that sit alongside a few reference ranges, each with its source.
//
// A real deployment takes the sample, method and printed range from the lab's own system,
// because they depend on the analyser and reagent kit each lab uses.

const S = { blood: 'Whole blood (EDTA)', serum: 'Serum', flu: 'Plasma (fluoride)', urine: 'Urine' };

const M = (sample, method) => ({ sample, method });
export const META = {
  /* Haematology */
  HGB: M(S.blood, 'Photometry (SLS)'), RBC: M(S.blood, 'Electrical impedance'), PCV: M(S.blood, 'Calculated'),
  MCV: M(S.blood, 'Calculated'), MCH: M(S.blood, 'Calculated'), MCHC: M(S.blood, 'Calculated'), RDW: M(S.blood, 'Calculated'),
  WBC: M(S.blood, 'Flow cytometry'), NEU: M(S.blood, 'Flow cytometry and microscopy'), LYM: M(S.blood, 'Flow cytometry and microscopy'),
  MON: M(S.blood, 'Flow cytometry and microscopy'), EOS: M(S.blood, 'Flow cytometry and microscopy'), BAS: M(S.blood, 'Flow cytometry and microscopy'),
  ANC: M(S.blood, 'Calculated'), ALC: M(S.blood, 'Calculated'), AMC: M(S.blood, 'Calculated'), AEC: M(S.blood, 'Calculated'), ABC: M(S.blood, 'Calculated'),
  ESR: M(S.blood, 'Modified Westergren'), PLT: M(S.blood, 'Electrical impedance'), MPV: M(S.blood, 'Calculated'),
  PDW: M(S.blood, 'Calculated'), PCT: M(S.blood, 'Calculated'),
  /* Lipids */
  CHOL: M(S.serum, 'Enzymatic (CHOD-POD)'), TG: M(S.serum, 'Enzymatic (GPO-POD)'), HDL: M(S.serum, 'Direct enzymatic'),
  LDL: M(S.serum, 'Calculated (Friedewald)'), VLDL: M(S.serum, 'Calculated'), NONHDL: M(S.serum, 'Calculated'),
  CHOLHDL: M(S.serum, 'Calculated'), LDLHDL: M(S.serum, 'Calculated'),
  /* Liver */
  TBIL: M(S.serum, 'Diazo'), DBIL: M(S.serum, 'Diazo'), IBIL: M(S.serum, 'Calculated'),
  AST: M(S.serum, 'IFCC without P5P'), ALT: M(S.serum, 'IFCC without P5P'), ALP: M(S.serum, 'IFCC (pNPP)'), GGT: M(S.serum, 'IFCC'),
  TP: M(S.serum, 'Biuret'), ALB: M(S.serum, 'Bromocresol green'), GLOB: M(S.serum, 'Calculated'), AGR: M(S.serum, 'Calculated'),
  /* Kidney and salts */
  CREA: M(S.serum, 'Enzymatic'), EGFR: M(S.serum, 'CKD-EPI 2021 equation'), UREA: M(S.serum, 'Urease-GLDH'),
  BUN: M(S.serum, 'Calculated'), BUNCR: M(S.serum, 'Calculated'), URIC: M(S.serum, 'Uricase-POD'),
  NA: M(S.serum, 'Ion selective electrode'), K: M(S.serum, 'Ion selective electrode'), CL: M(S.serum, 'Ion selective electrode'),
  CA: M(S.serum, 'Arsenazo III'), PHOS: M(S.serum, 'Phosphomolybdate UV'), MG: M(S.serum, 'Xylidyl blue'),
  /* Sugar */
  FBS: M(S.flu, 'Hexokinase'), PPBS: M(S.flu, 'Hexokinase'), HBA1C: M(S.blood, 'HPLC, NGSP certified'),
  EAG: M(S.blood, 'Calculated from HbA1c'), INS: M(S.serum, 'CLIA'), HOMA: M(S.serum, 'Calculated'),
  /* Immunoassays */
  TSH: M(S.serum, 'CLIA'), FT4: M(S.serum, 'CLIA'), FT3: M(S.serum, 'CLIA'), T3: M(S.serum, 'CLIA'), ATPO: M(S.serum, 'CLIA'),
  B12: M(S.serum, 'CLIA'), FOLATE: M(S.serum, 'CLIA'), VITD: M(S.serum, 'CLIA'), FERR: M(S.serum, 'CLIA'),
  FE: M(S.serum, 'Ferrozine'), TIBC: M(S.serum, 'Ferrozine'), UIBC: M(S.serum, 'Ferrozine'), TSAT: M(S.serum, 'Calculated'),
  CRP: M(S.serum, 'Immunoturbidimetry, high sensitivity'),
  APOA1: M(S.serum, 'Immunoturbidimetry'), APOB: M(S.serum, 'Immunoturbidimetry'), LPA: M(S.serum, 'Immunoturbidimetry'), HCY: M(S.serum, 'Enzymatic cycling'),
  PRL: M(S.serum, 'CLIA'), FSH: M(S.serum, 'CLIA'), LH: M(S.serum, 'CLIA'), AMH: M(S.serum, 'CLIA'), TESTO: M(S.serum, 'CLIA'), PSA: M(S.serum, 'CLIA'),
  /* Urine */
  UCOL: M(S.urine, 'Visual'), UAPP: M(S.urine, 'Visual'), UPH: M(S.urine, 'Reagent strip'), USG: M(S.urine, 'Reagent strip'),
  UPRO: M(S.urine, 'Reagent strip'), UGLU: M(S.urine, 'Reagent strip'), UKET: M(S.urine, 'Reagent strip'),
  UPUS: M(S.urine, 'Microscopy'), URBC: M(S.urine, 'Microscopy'), UEPI: M(S.urine, 'Microscopy')
};

// Where reference text on a report has more than one line, Indian labs print the categories.
export const PRINTED = {
  CHOL: ['Desirable: < 200', 'Borderline high: 200 – 239', 'High: ≥ 240'],
  TG: ['Normal: < 150', 'Borderline high: 150 – 199', 'High: 200 – 499', 'Very high: ≥ 500'],
  LDL: ['Optimal: < 100', 'Near optimal: 100 – 129', 'Borderline high: 130 – 159', 'High: 160 – 189', 'Very high: ≥ 190'],
  FBS: ['Normal: 70 – 99', 'Prediabetes: 100 – 125', 'Diabetes: ≥ 126'],
  HBA1C: ['Normal: < 5.7', 'Prediabetes: 5.7 – 6.4', 'Diabetes: ≥ 6.5'],
  VITD: ['Deficient: < 20', 'Insufficient: 20 – 29', 'Sufficient: 30 – 100', 'Higher than needed: 100 – 150', 'Possible toxicity: > 150'],
  EGFR: ['Normal or high: ≥ 90', 'Mildly decreased: 60 – 89', 'Mild to moderate: 45 – 59', 'Moderate to severe: 30 – 44', 'Severe: 15 – 29', 'Kidney failure: < 15']
};

export const SOURCES = {
  ada: { name: 'American Diabetes Association, Standards of Care in Diabetes 2025', short: 'ADA 2025' },
  csi: { name: 'Cardiological Society of India, Clinical Practice Guidelines for Dyslipidaemia 2023', short: 'CSI 2023' },
  vitd: { name: 'Indian consensus on vitamin D, Indian Journal of Endocrinology and Metabolism 2025', short: 'Indian vitamin D consensus' },
  kdigo: { name: 'KDIGO 2024 Clinical Practice Guideline for Chronic Kidney Disease', short: 'KDIGO 2024' },
  crit: { name: 'Critical value limits based on a published hospital laboratory list (University of Iowa Health Care)', short: 'Critical limits' },
  ref: { name: 'Typical adult reference intervals used on Indian laboratory reports. Each lab validates and prints its own.', short: 'Reference interval' }
};

// Guideline categories. "stages" places the value in one band. "targets" lists goals that depend on
// a person's heart risk group, which only their doctor can decide, so the portal never picks one.
export const GUIDE = {
  FBS: { kind: 'stages', src: 'ada', note: 'A diagnosis needs a repeat test on another day.',
    bands: [{ to: 100, label: 'Normal', st: 'normal' }, { to: 126, label: 'Prediabetes range', st: 'borderline' }, { label: 'Diabetes range', st: 'high' }] },
  HBA1C: { kind: 'stages', src: 'ada', note: 'A diagnosis needs a repeat test, or a second test that agrees.',
    bands: [{ to: 5.7, label: 'Normal', st: 'normal' }, { to: 6.5, label: 'Prediabetes range', st: 'borderline' }, { label: 'Diabetes range', st: 'high' }] },
  VITD: { kind: 'stages', src: 'vitd', note: 'The consensus suggests 40 to 60 ng/mL as a target when treating low levels.',
    bands: [{ to: 20, label: 'Deficient', st: 'low' }, { to: 30, label: 'Insufficient', st: 'borderline' }, { to: 100, label: 'Sufficient', st: 'normal' }, { to: 150, label: 'Higher than needed', st: 'borderline' }, { label: 'Possible toxicity', st: 'high' }] },
  EGFR: { kind: 'stages', src: 'kdigo', note: 'A stage is given only when results stay at this level for at least 3 months. Your doctor reads it with urine protein and your history.',
    bands: [{ to: 15, label: 'G5 · Kidney failure', st: 'critical' }, { to: 30, label: 'G4 · Severely decreased', st: 'high' }, { to: 45, label: 'G3b · Moderately to severely decreased', st: 'high' },
      { to: 60, label: 'G3a · Mildly to moderately decreased', st: 'borderline' }, { to: 90, label: 'G2 · Mildly decreased', st: 'normal' }, { label: 'G1 · Normal or high', st: 'normal' }] },
  LDL: { kind: 'targets', src: 'csi', note: 'Your doctor decides which risk group applies to you.',
    targets: [{ group: 'Low or moderate risk', below: 100 }, { group: 'High risk', below: 70 }, { group: 'Very high risk', below: 55 }] },
  NONHDL: { kind: 'targets', src: 'csi', note: 'Your doctor decides which risk group applies to you.',
    targets: [{ group: 'Low or moderate risk', below: 130 }, { group: 'High risk', below: 100 }, { group: 'Very high risk', below: 85 }] }
};

// Lab sections in the order Indian reports print them.
export const DEPARTMENTS = [
  { name: 'Haematology', panels: ['rbc', 'wbc', 'plt'] },
  { name: 'Biochemistry', panels: ['sugar', 'lipid', 'heart', 'lft', 'kft', 'lytes', 'vitd', 'iron', 'inflam'] },
  { name: 'Immunoassay', panels: ['thyroid', 'b12', 'hormones'] },
  { name: 'Clinical Pathology', panels: ['urine'] }
];
