import { sql } from 'drizzle-orm';
import { pgTable, uuid, text, jsonb, numeric, timestamp, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { categoryEnum, machineEnum, rarityEnum } from './enums';

export const parts = pgTable('parts', {
  id: uuid('id').defaultRandom().primaryKey(),
  partNumber: text('part_number'),
  altPartNumbers: text('alt_part_numbers').array().notNull().default(sql`'{}'::text[]`),
  name: text('name').notNull(),
  categories: categoryEnum('categories').array().notNull().default(sql`'{}'`),
  description: text('description'), // written by admins/contributors only, never copied from a source
  compatibility: machineEnum('compatibility').array().notNull().default(sql`'{}'`),
  compatibilityOther: text('compatibility_other'),
  originalFinish: text('original_finish'),
  productionCountry: text('production_country'),
  rarity: rarityEnum('rarity'), // suggested; each collector sets their own on the entry
  adminLockedFields: text('admin_locked_fields').array().notNull().default(sql`'{}'::text[]`),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('parts_part_number_idx').on(t.partNumber),
  index('parts_alt_part_numbers_idx').using('gin', t.altPartNumbers),
]);

// Server-only like the other parts tables. Hidden until approved_at is set.
export const partPhotos = pgTable('part_photos', {
  id: uuid('id').defaultRandom().primaryKey(),
  partId: uuid('part_id').notNull().references(() => parts.id, { onDelete: 'cascade' }),
  userId: uuid('user_id'), // null for openly licensed photos, which carry credit instead
  r2Key: text('r2_key').notNull().unique(),
  credit: text('credit'),
  creditUrl: text('credit_url'),
  approvedAt: timestamp('approved_at', { withTimezone: true }),
  approvedBy: uuid('approved_by'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('part_photos_part_idx').on(t.partId)]);

// Our own copy of each photo shown from a source (workers/scraper/src/modules/images.ts). Server-only.
export const sourceImages = pgTable('source_images', {
  url: text('url').primaryKey(), // part_sources.image_url
  r2Key: text('r2_key').notNull(),
  copiedAt: timestamp('copied_at', { withTimezone: true }).notNull().defaultNow(),
});

export const partSources = pgTable('part_sources', {
  id: uuid('id').defaultRandom().primaryKey(),
  partId: uuid('part_id').notNull().references(() => parts.id, { onDelete: 'cascade' }),
  source: text('source').notNull(),
  externalId: text('external_id').notNull(),
  url: text('url').notNull(),
  title: text('title'), // the shop's product name
  variants: jsonb('variants'), // [{ title, sku, price, available, matched }], shops only
  imageUrl: text('image_url'), // the shop's own photo, shown with credit from our copy (source_images)
  retailPrice: numeric('retail_price', { precision: 10, scale: 2 }),
  currency: text('currency').notNull().default('USD'),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex('part_sources_part_source_external_uq').on(t.partId, t.source, t.externalId),
  index('part_sources_source_external_idx').on(t.source, t.externalId),
]);
