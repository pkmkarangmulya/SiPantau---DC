// src/db/schema.ts
import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name'),
  role: text('role').notNull().default('puskesmas'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const cases = pgTable('cases', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  caseId: text('case_id').notNull().unique(),
  patientName: text('patient_name').notNull(),
  nik: text('nik'),
  age: integer('age'),
  gender: text('gender'),
  address: text('address'),
  village: text('village'),
  district: text('district'),
  diagnosis: text('diagnosis'),
  labResult: text('lab_result'),
  status: text('status').default('suspect'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const puskesmas = pgTable('puskesmas', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  district: text('district').notNull(),
  contactPerson: text('contact_person'),
  phone: text('phone'),
});

export const usersRelations = relations(users, ({ many }) => ({
  cases: many(cases),
}));

export const casesRelations = relations(cases, ({ one }) => ({
  author: one(users, {
    fields: [cases.userId],
    references: [users.id],
  }),
}));
