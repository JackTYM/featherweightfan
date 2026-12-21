import { pgTable, uuid, text, integer, timestamp, primaryKey, index } from 'drizzle-orm/pg-core';
import { ownerDefault } from './_rls';
import { entries } from './entries';

export const studioCollections = pgTable('studio_collections', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().default(ownerDefault),
  name: text('name').notNull(),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('studio_collections_user_idx').on(t.userId)]);

export const studioCollectionEntries = pgTable('studio_collection_entries', {
  collectionId: uuid('collection_id').notNull().references(() => studioCollections.id, { onDelete: 'cascade' }),
  entryId: uuid('entry_id').notNull().references(() => entries.id, { onDelete: 'cascade' }),
  sortOrder: integer('sort_order').notNull().default(0),
}, (t) => [primaryKey({ columns: [t.collectionId, t.entryId] })]);
