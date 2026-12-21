import { sql } from 'drizzle-orm';
import { pgTable, uuid, text, boolean, timestamp, check } from 'drizzle-orm/pg-core';
import { ownerDefault } from './_rls';
import { userRoleEnum } from './enums';

export const profiles = pgTable('profiles', {
  id: uuid('id').primaryKey().default(ownerDefault),
  username: text('username').notNull().unique(),
  displayName: text('display_name').notNull(),
  avatarUrl: text('avatar_url'),
  bio: text('bio'),
  isPublic: boolean('is_public').notNull().default(false),
  role: userRoleEnum('role').notNull().default('user'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check('profiles_username_format', sql`${t.username} ~ '^[a-z0-9-]{3,30}$'`),
]);
