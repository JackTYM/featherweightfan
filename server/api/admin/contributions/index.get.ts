import { CONTRIBUTION_STATUSES, type ContributionStatus } from '#shared/constants';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  const raw = getQuery(event).status;
  const status: ContributionStatus = CONTRIBUTION_STATUSES.includes(raw as ContributionStatus) ? (raw as ContributionStatus) : 'pending';
  const rows = await useSql(event)`
    select c.id, c.part_id, c.proposed, c.note, c.status, c.review_note, c.created_at,
           pr.username,
           case when p.id is null then null else to_jsonb(p) - 'admin_locked_fields' end as current_part
    from part_contributions c
    left join profiles pr on pr.id = c.user_id
    left join parts p on p.id = c.part_id
    where c.status = ${status}::contribution_status
    order by c.created_at
    limit 200`;
  return { items: rows };
});
