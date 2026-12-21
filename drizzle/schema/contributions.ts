import { pgTable, uuid, text, jsonb, timestamp, index } from 'drizzle-orm/pg-core';
import { ownerDefault } from './_rls';
import { contributionStatusEnum } from './enums';
import { parts } from './parts';

export const partContributions = pgTable('part_contributions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().default(ownerDefault),
  partId: uuid('part_id').references(() => parts.id, { onDelete: 'cascade' }), // null = proposes a new part
  proposed: jsonb('proposed').notNull(),
  note: text('note'),
  status: contributionStatusEnum('status').notNull().default('pending'),
  reviewedBy: uuid('reviewed_by'),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  reviewNote: text('review_note'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('part_contributions_status_idx').on(t.status)]);
