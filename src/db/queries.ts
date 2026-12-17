// src/db/queries.ts
import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { cases, users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, name?: string, role?: string) {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email, name, role: role || 'puskesmas' })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, ...(name ? { name } : {}), ...(role ? { role } : {}) },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getCasesForUser(uid: string) {
  try {
    return await db
      .select({
        id: cases.id,
        caseId: cases.caseId,
        patientName: cases.patientName,
        nik: cases.nik,
        age: cases.age,
        gender: cases.gender,
        address: cases.address,
        village: cases.village,
        district: cases.district,
        diagnosis: cases.diagnosis,
        labResult: cases.labResult,
        status: cases.status,
        createdAt: cases.createdAt,
      })
      .from(cases)
      .innerJoin(users, eq(cases.userId, users.id))
      .where(eq(users.uid, uid));
  } catch (error) {
    console.error('Failed to fetch cases:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createCase(uid: string, data: {
  caseId: string;
  patientName: string;
  nik?: string;
  age?: number;
  gender?: string;
  address?: string;
  village?: string;
  district?: string;
  diagnosis?: string;
  labResult?: string;
  status?: string;
}) {
  try {
    const userRow = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!userRow.length) {
      throw new Error('User not found in database.');
    }
    const userId = userRow[0].id;

    const result = await db
      .insert(cases)
      .values({
        userId,
        ...data,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Failed to create case:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
