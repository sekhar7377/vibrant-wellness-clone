// Health checkup packages. Each one lists the lab panels it includes; '*' means the whole
// panel, an array names the tests taken from that panel. These are sample packages built from
// the tests most Indian "full body checkup" packages carry. Replace them with the lab's own list.
export const PACKAGES = {
  essential: {
    name: 'Full Body Checkup Essential',
    short: 'Essential',
    blurb: 'Blood count, sugar, cholesterol, liver, kidney, thyroid and urine.',
    panels: {
      rbc: '*', wbc: '*', plt: '*', inflam: ['ESR'],
      sugar: ['FBS', 'HBA1C', 'EAG'], lipid: '*', lft: '*', kft: '*',
      thyroid: ['T3', 'FT4', 'TSH'], urine: '*'
    }
  },
  advanced: {
    name: 'Full Body Checkup Advanced',
    short: 'Advanced',
    blurb: 'Everything in Essential, plus vitamins, iron, salts, calcium and hs-CRP.',
    panels: {
      rbc: '*', wbc: '*', plt: '*', inflam: '*',
      sugar: ['FBS', 'PPBS', 'HBA1C', 'EAG'], lipid: '*', lft: '*', kft: '*',
      thyroid: ['T3', 'FT4', 'FT3', 'TSH'], urine: '*', lytes: '*',
      b12: ['B12'], vitd: ['VITD', 'CA', 'PHOS'], iron: ['FE', 'TIBC', 'UIBC', 'TSAT']
    }
  },
  senior: {
    name: 'Senior Citizen Health Checkup',
    short: 'Senior',
    blurb: 'Blood count, sugar, cholesterol, liver, kidney, salts, thyroid, vitamins, PSA for men and urine.',
    panels: {
      rbc: '*', wbc: '*', plt: '*', inflam: '*',
      sugar: ['FBS', 'PPBS', 'HBA1C', 'EAG'], lipid: '*', lft: '*', kft: '*', lytes: '*',
      thyroid: ['T3', 'FT4', 'TSH'], urine: '*', b12: ['B12'], vitd: ['VITD', 'CA', 'PHOS'], hormones: ['PSA']
    }
  },
  comprehensive: {
    name: 'Full Body Checkup Comprehensive',
    short: 'Comprehensive',
    blurb: 'Everything in Advanced, plus heart risk markers, hormones, insulin, ferritin and folate.',
    panels: '*'
  }
};

// Which package each sample patient took. In the live portal this comes from the lab's report record.
export const PATIENT_PACKAGE = { ananya: 'comprehensive', rahul: 'advanced', srinivas: 'senior', female: 'comprehensive', male: 'advanced' };

export function packageFor(pt) { return PACKAGES[PATIENT_PACKAGE[pt]] || PACKAGES.comprehensive; }

export function inPackage(pkg, panelId, key) {
  if (pkg.panels === '*') return true;
  const p = pkg.panels[panelId];
  return p === '*' || (Array.isArray(p) && p.includes(key));
}
