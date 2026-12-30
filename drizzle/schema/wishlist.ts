import { pgTable, uuid, text, integer, numeric, timestamp, index } from 'drizzle-orm/pg-core';
import { ownerDefault } from './_rls';
import { parts } from './parts';

export const wishlistItems = pgTable('wishlist_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().default(ownerDefault),
  partId: uuid('part_id').references(() => parts.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  partNumber: text('part_number'),
  targetPrice: numeric('target_price', { precision: 10, scale: 2 }),
  notes: text('notes'),
  priority: integer('priority').notNull().default(2), // 1 high, 2 normal, 3 low
  photoKey: text('photo_key'), // the collector's own picture; without one the linked part's is shown
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('wishlist_items_user_idx').on(t.userId)]);
