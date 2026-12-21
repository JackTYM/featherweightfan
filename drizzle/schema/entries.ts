import { sql } from 'drizzle-orm';
import { pgTable, uuid, text, boolean, integer, numeric, date, timestamp, index, unique, check } from 'drizzle-orm/pg-core';
import { ownerDefault } from './_rls';
import { categoryEnum, machineEnum, rarityEnum } from './enums';
import { parts } from './parts';

export const entries = pgTable('entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().default(ownerDefault),
  partId: uuid('part_id').references(() => parts.id, { onDelete: 'set null' }),
  partNumber: text('part_number'),
  name: text('name').notNull(),
  partType: text('part_type'),
  categories: categoryEnum('categories').array().notNull().default(sql`'{}'`),
  description: text('description'),
  compatibility: machineEnum('compatibility').array().notNull().default(sql`'{}'`),
  compatibilityOther: text('compatibility_other'),
  originalFinish: text('original_finish'),
  additionalFinish: text('additional_finish'),
  notes: text('notes'),
  rarity: rarityEnum('rarity'),
  withOriginalBox: boolean('with_original_box').notNull().default(false),
  productionCountry: text('production_country'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('entries_user_idx').on(t.userId)]);

export const entryLinks = pgTable('entry_links', {
  id: uuid('id').defaultRandom().primaryKey(),
  entryId: uuid('entry_id').notNull().references(() => entries.id, { onDelete: 'cascade' }),
  linkedEntryId: uuid('linked_entry_id').notNull().references(() => entries.id, { onDelete: 'cascade' }),
  note: text('note'),
}, (t) => [
  unique('entry_links_pair_uq').on(t.entryId, t.linkedEntryId),
  check('entry_links_not_self', sql`${t.entryId} <> ${t.linkedEntryId}`),
]);

export const valuations = pgTable('valuations', {
  id: uuid('id').defaultRandom().primaryKey(),
  entryId: uuid('entry_id').notNull().references(() => entries.id, { onDelete: 'cascade' }),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').notNull().default('USD'),
  valuedOn: date('valued_on').notNull(),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('valuations_entry_idx').on(t.entryId)]);

export const entryPhotos = pgTable('entry_photos', {
  id: uuid('id').defaultRandom().primaryKey(),
  entryId: uuid('entry_id').notNull().references(() => entries.id, { onDelete: 'cascade' }),
  r2Key: text('r2_key').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  caption: text('caption'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('entry_photos_entry_idx').on(t.entryId)]);

export const entryDocuments = pgTable('entry_documents', {
  id: uuid('id').defaultRandom().primaryKey(),
  entryId: uuid('entry_id').notNull().references(() => entries.id, { onDelete: 'cascade' }),
  r2Key: text('r2_key').notNull(),
  filename: text('filename').notNull(),
  mime: text('mime').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('entry_documents_entry_idx').on(t.entryId)]);
