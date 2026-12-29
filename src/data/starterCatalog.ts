import type { PublicRecord } from './libraryData';

/**
 * Sanitized starter catalog of 8 recent CDRRMD academic studies for the public Library view.
 * Intentionally excludes IC numbers, cancelled requests, scanned filenames, internal routing
 * notes, and private Google Drive links.
 */
export const STARTER_PUBLIC_RECORDS: PublicRecord[] = [
  {
    id: 'pub-entertainment-district',
    title: 'A Proposed Integrated Entertainment Lifestyle District in Butuan City',
    summary:
      'Thesis evaluating disaster risk and hazard considerations for a proposed integrated lifestyle district in Butuan City.',
    researchers: ['Jana Kathryn B. Agustin', 'Honey Mae D. Tan'],
    institution: 'University of Science and Technology of Southern Philippines (USTP)',
    institutionShort: 'USTP',
    divisions: ['HMD', 'PDMD'],
    status: 'Endorsed',
    dateReceived: '16 Dec 26',
    isoDate: '2026-12-16',
  },
  {
    id: 'pub-vet-zoonotic-complex',
    title:
      'A Proposed Veterinary Medical and Zoonotic Disease Research Complex in Caraga',
    summary:
      'Architectural thesis incorporating regional disaster risk and hazard assessment for a proposed veterinary medical research complex.',
    researchers: ['Jebert S. Managuit', 'Cyriel Auditor', 'Yuri Dianalan'],
    institution: 'University of Science and Technology of Southern Philippines (USTP)',
    institutionShort: 'USTP',
    divisions: ['HMD', 'PDMD'],
    status: 'Endorsed',
    dateReceived: '16 Dec 26',
    isoDate: '2026-12-16',
  },
  {
    id: 'pub-mmac-preparedness-ref',
    title: 'Disaster Preparedness Reference Materials Study',
    summary:
      'Academic research reviewing institutional disaster preparedness reference materials and readiness frameworks.',
    researchers: ['Mariel G. Cabusao'],
    institution: 'Merchant Marine Academy of Caraga, Inc.',
    institutionShort: 'MMAC',
    divisions: ['DPD'],
    status: 'Endorsed',
    dateReceived: '15 Dec 26',
    isoDate: '2026-12-15',
  },
  {
    id: 'pub-brgy-lumbocan-env',
    title:
      'Geographic and Environmental Data Covering All Puroks of Brgy Lumbocan for Academic Research and Thesis Purpose',
    summary:
      'Academic thesis focusing on geographic and environmental conditions across the puroks of Barangay Lumbocan.',
    researchers: ['Kyle Andrew P. Ancheta'],
    institution: 'Caraga State University (CSU)',
    institutionShort: 'CSU',
    divisions: ['HMD'],
    status: 'Endorsed',
    dateReceived: '15 Dec 26',
    isoDate: '2026-12-15',
  },
  {
    id: 'pub-gis-road-crash-response',
    title:
      'Developing GIS-Based Spatial Optimization Map for Emergency Response Station Coverage in Road Accident-Prone Areas of Butuan City',
    summary:
      'Thesis applying GIS spatial optimization to emergency response station coverage across road accident-prone areas.',
    researchers: ['Quinn Ralph Gabrielle O. Decena'],
    institution: 'Caraga State University (CSU)',
    institutionShort: 'CSU',
    divisions: ['HMD'],
    status: 'Endorsed',
    dateReceived: '26 Nov 26',
    isoDate: '2026-11-26',
  },
  {
    id: 'pub-household-first-aid',
    title:
      'First-Aid Knowledge and Self-Reported Emergency Practices among Household Heads',
    summary:
      'Study examining household emergency preparedness, community incident context, and first-aid practices.',
    researchers: ['Marc Jed Lague'],
    institution: 'Father Saturnino Urios University (FSUU)',
    institutionShort: 'FSUU',
    divisions: ['HMD'],
    status: 'Endorsed',
    dateReceived: '27 Oct 26',
    isoDate: '2026-10-27',
  },
  {
    id: 'pub-riverfront-cultural-complex',
    title:
      'Mixed-Use Commercial: Proposed Riverfront Cultural Mixed-Use Development Complex in Butuan City',
    summary:
      'Hazard, disaster risk, and climate-related background study for a proposed riverfront cultural development complex.',
    researchers: ['Shanaiah Isabel Minoza', 'Jiferjuen G. Gonzaga'],
    institution: 'University of Science and Technology of Southern Philippines (USTP)',
    institutionShort: 'USTP',
    divisions: ['HMD'],
    status: 'Endorsed',
    dateReceived: '10 Oct 26',
    isoDate: '2026-10-10',
  },
  {
    id: 'pub-agusan-river-validation',
    title:
      'Implementation of Risk Disaster and Management of Barangays Along the Agusan River in Butuan City',
    summary:
      'Research instrument validation study on barangay disaster risk reduction and management along the Agusan River.',
    researchers: ['Engr. Wen Kok L. Chiang II'],
    institution: 'Father Saturnino Urios University (FSUU) - Graduate School',
    institutionShort: 'FSUU Graduate School',
    divisions: [],
    status: 'Validation',
    dateReceived: '7 Oct 26',
    isoDate: '2026-10-07',
  },
];
