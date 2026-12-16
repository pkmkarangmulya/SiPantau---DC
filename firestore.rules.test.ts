/**
 * Phase 0 Payload-First Security Test Specification (`firestore.rules.test.ts`)
 * Verifies that all adversarial payloads are rejected (PERMISSION_DENIED)
 * and authorized operations succeed against `firestore.rules`.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOW';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Case Read',
    operation: 'get',
    path: '/cases/case-1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoof Write',
    operation: 'create',
    path: '/app_settings/global',
    auth: {
      uid: 'spoof-uid',
      email: 'rizkinurul71@gmail.com',
      email_verified: false,
    },
    payload: { themePresetId: 'kemenkes-emerald' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Self-Assigned Dinkes Role Escalation',
    operation: 'create',
    path: '/users/usr-attacker',
    auth: {
      uid: 'usr-attacker',
      email: 'attacker@example.com',
      email_verified: true,
    },
    payload: {
      uid: 'usr-attacker',
      displayName: 'Attacker',
      role: 'dinkes',
      unitName: 'Fake Dinkes',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unauthorized Admin Marker Creation',
    operation: 'create',
    path: '/admins/usr-attacker',
    auth: {
      uid: 'usr-attacker',
      email: 'attacker@example.com',
      email_verified: true,
    },
    payload: { uid: 'usr-attacker', email: 'attacker@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-User PII Private Doc Read',
    operation: 'get',
    path: '/users/usr-victim/private/info',
    auth: {
      uid: 'usr-other',
      email: 'other@garutkab.go.id',
      email_verified: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Blanket Unscoped Case List Scrape',
    operation: 'list',
    path: '/cases',
    auth: {
      uid: 'usr-pkm-a',
      email: 'pkm.a@garutkab.go.id',
      email_verified: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow Ghost Field Injection on Case Create',
    operation: 'create',
    path: '/cases/case-shadow-1',
    auth: {
      uid: 'usr-pkm-a',
      email: 'pkm.a@garutkab.go.id',
      email_verified: true,
    },
    payload: {
      id: 'case-shadow-1',
      puskesmasId: 'pkm-garut-1030644',
      reportedByUserId: 'usr-pkm-a',
      ghostField: 'injected',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Identity Spoofing on Case Create',
    operation: 'create',
    path: '/cases/case-spoof-1',
    auth: {
      uid: 'usr-pkm-a',
      email: 'pkm.a@garutkab.go.id',
      email_verified: true,
    },
    payload: {
      id: 'case-spoof-1',
      puskesmasId: 'pkm-garut-1030644',
      reportedByUserId: 'usr-admin-other',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Terminal State Tampering on Verified Case',
    operation: 'update',
    path: '/cases/case-verified',
    auth: {
      uid: 'usr-pkm-a',
      email: 'pkm.a@garutkab.go.id',
      email_verified: true,
    },
    payload: { namaPasien: 'Tampered Name' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Self-Verification Status Escalation by Puskesmas',
    operation: 'update',
    path: '/cases/case-pending',
    auth: {
      uid: 'usr-pkm-a',
      email: 'pkm.a@garutkab.go.id',
      email_verified: true,
    },
    payload: { verificationStatus: 'Terverifikasi' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Path ID Poisoning Injection',
    operation: 'create',
    path: '/cases/bad..id$$overflow',
    auth: {
      uid: 'rizkinurul71-uid',
      email: 'rizkinurul71@gmail.com',
      email_verified: true,
    },
    payload: { id: 'bad..id$$overflow' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Client Timestamp Forgery & Immutable Field Mutation',
    operation: 'update',
    path: '/cases/case-pending',
    auth: {
      uid: 'usr-pkm-a',
      email: 'pkm.a@garutkab.go.id',
      email_verified: true,
    },
    payload: { createdAt: '1999-01-01T00:00:00Z', updatedAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 13,
    name: 'Shadow PII Field Injection on Public Case Summary',
    operation: 'create',
    path: '/public_cases/case-pub-pii',
    auth: {
      uid: 'usr-pkm-a',
      email: 'pkm.a@garutkab.go.id',
      email_verified: true,
    },
    payload: { id: 'case-pub-pii', nik: '3205010000000001', namaPasien: 'Leaked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 14,
    name: 'Non-Admin Officer Roster Scrape',
    operation: 'list',
    path: '/officer_accounts',
    auth: {
      uid: 'usr-pkm-a',
      email: 'pkm.a@garutkab.go.id',
      email_verified: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 15,
    name: 'Cross-Email Account Invite Read',
    operation: 'get',
    path: '/account_invites/b3RoZXJAZ2FydXRrYWIuZ28uaWQ',
    auth: {
      uid: 'usr-pkm-a',
      email: 'pkm.a@garutkab.go.id',
      email_verified: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 16,
    name: 'Unauthenticated Username Registry Scrape',
    operation: 'get',
    path: '/usernames/super_admin',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 17,
    name: 'Empty puskesmasId Cross-Tenant Kelurahan Overwrite',
    operation: 'update',
    path: '/wilayah_kelurahan/kel-unassigned',
    auth: {
      uid: 'usr-unassigned',
      email: 'unassigned@sismonev-dbd.internal',
      email_verified: false,
    },
    payload: { population: 999999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 18,
    name: 'Cross-Owner Case Delete Within Same Facility',
    operation: 'delete',
    path: '/cases/case-reported-by-other',
    auth: {
      uid: 'usr-pkm-other',
      email: 'other.pkm@garutkab.go.id',
      email_verified: true,
    },
    expected: 'PERMISSION_DENIED',
  },
];
