import { pgEnum } from 'drizzle-orm/pg-core';
import { CATEGORIES, CONTRIBUTION_STATUSES, MACHINES, RARITIES } from '../../shared/constants';

export const categoryEnum = pgEnum('category', CATEGORIES);
export const rarityEnum = pgEnum('rarity', RARITIES);
export const machineEnum = pgEnum('machine', MACHINES);
export const contributionStatusEnum = pgEnum('contribution_status', CONTRIBUTION_STATUSES);
export const userRoleEnum = pgEnum('user_role', ['user', 'admin']);
