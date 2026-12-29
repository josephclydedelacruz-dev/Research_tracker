/**
 * Security Rule Matrix — Butuan City CDRRMD Research Library
 * Documents the 12 adversarial ("Dirty Dozen") assertions verified against firestore.rules.
 * Run with @firebase/rules-unit-testing against a local Firestore emulator if desired.
 */

export interface SecurityTestCase {
  id: string;
  description: string;
  actor: 'anonymous' | 'researcherA' | 'researcherB' | 'unverifiedAdmin' | 'admin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'PERMISSION_DENIED' | 'ALLOW';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 'DD-01',
    description: 'Anonymous user reads sensitive tracker record',
    actor: 'anonymous',
    operation: 'get',
    path: 'sensitiveRecords/rec-5223',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Researcher reads private Google Drive repository settings',
    actor: 'researcherA',
    operation: 'get',
    path: 'privateSettings/repository',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Researcher lists sensitiveRecords collection',
    actor: 'researcherA',
    operation: 'list',
    path: 'sensitiveRecords',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Unverified token matching admin email reads sensitive record',
    actor: 'unverifiedAdmin',
    operation: 'get',
    path: 'sensitiveRecords/rec-5223',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'Researcher attempts self-promotion in admins collection',
    actor: 'researcherA',
    operation: 'create',
    path: 'admins/researcherA',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'Researcher A attempts to read Researcher B private profile',
    actor: 'researcherA',
    operation: 'get',
    path: 'researcherProfiles/researcherB',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Researcher injects ghost role field on profile create',
    actor: 'researcherA',
    operation: 'create',
    path: 'researcherProfiles/researcherA',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    description: 'Researcher A scrapes all sharedGrants without email scope',
    actor: 'researcherA',
    operation: 'list',
    path: 'sharedGrants',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'Researcher creates unauthorized share grant',
    actor: 'researcherA',
    operation: 'create',
    path: 'sharedGrants/fake-grant',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    description: 'Researcher mutates public catalog entry',
    actor: 'researcherA',
    operation: 'update',
    path: 'publicRecords/rec-4661',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Admin creates orphaned share grant referencing missing sensitiveRecord',
    actor: 'admin',
    operation: 'create',
    path: 'sharedGrants/orphan-grant',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Admin injects invalid long document ID or oversized title',
    actor: 'admin',
    operation: 'create',
    path: 'sensitiveRecords/bad$id',
    expected: 'PERMISSION_DENIED',
  },
];
