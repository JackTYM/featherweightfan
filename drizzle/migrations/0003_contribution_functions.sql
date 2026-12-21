-- Applies a validated patch (keys = PART_FIELDS) to a part, or creates one when p_part_id is null.
-- Every key in the patch is added to admin_locked_fields so the scraper never overwrites it.
CREATE OR REPLACE FUNCTION public.apply_part_patch(p_part_id uuid, p_patch jsonb) RETURNS uuid
LANGUAGE plpgsql AS $$
DECLARE
  r parts;
  v_keys text[] := ARRAY(SELECT jsonb_object_keys(p_patch));
  v_id uuid;
BEGIN
  r := jsonb_populate_record(NULL::parts, p_patch);
  IF p_part_id IS NULL THEN
    INSERT INTO parts (part_number, alt_part_numbers, name, categories, description, compatibility,
                       compatibility_other, original_finish, production_country, rarity, admin_locked_fields)
    VALUES (r.part_number, coalesce(r.alt_part_numbers, '{}'), r.name, coalesce(r.categories, '{}'), r.description,
            coalesce(r.compatibility, '{}'), r.compatibility_other, r.original_finish, r.production_country,
            r.rarity, v_keys)
    RETURNING id INTO v_id;
    RETURN v_id;
  END IF;

  UPDATE parts SET
    part_number         = CASE WHEN p_patch ? 'part_number'         THEN r.part_number                     ELSE part_number END,
    alt_part_numbers    = CASE WHEN p_patch ? 'alt_part_numbers'    THEN coalesce(r.alt_part_numbers, '{}') ELSE alt_part_numbers END,
    name                = CASE WHEN p_patch ? 'name'                THEN r.name                            ELSE name END,
    categories          = CASE WHEN p_patch ? 'categories'          THEN coalesce(r.categories, '{}')      ELSE categories END,
    description         = CASE WHEN p_patch ? 'description'         THEN r.description                     ELSE description END,
    compatibility       = CASE WHEN p_patch ? 'compatibility'       THEN coalesce(r.compatibility, '{}')   ELSE compatibility END,
    compatibility_other = CASE WHEN p_patch ? 'compatibility_other' THEN r.compatibility_other             ELSE compatibility_other END,
    original_finish     = CASE WHEN p_patch ? 'original_finish'     THEN r.original_finish                 ELSE original_finish END,
    production_country  = CASE WHEN p_patch ? 'production_country'  THEN r.production_country              ELSE production_country END,
    rarity              = CASE WHEN p_patch ? 'rarity'              THEN r.rarity                          ELSE rarity END,
    admin_locked_fields = ARRAY(SELECT DISTINCT f FROM unnest(admin_locked_fields || v_keys) AS f ORDER BY f)
  WHERE id = p_part_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'part % not found', p_part_id;
  END IF;
  RETURN p_part_id;
END $$;
--> statement-breakpoint

CREATE OR REPLACE FUNCTION public.approve_contribution(p_id uuid, p_reviewer uuid, p_note text, p_patch jsonb) RETURNS uuid
LANGUAGE plpgsql AS $$
DECLARE
  v_part uuid;
BEGIN
  SELECT part_id INTO v_part FROM part_contributions WHERE id = p_id AND status = 'pending' FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'contribution % is not pending', p_id;
  END IF;
  v_part := public.apply_part_patch(v_part, p_patch);
  UPDATE part_contributions
     SET part_id = v_part, status = 'approved', reviewed_by = p_reviewer, reviewed_at = now(), review_note = p_note
   WHERE id = p_id;
  RETURN v_part;
END $$;
--> statement-breakpoint

REVOKE EXECUTE ON FUNCTION public.apply_part_patch(uuid, jsonb) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.approve_contribution(uuid, uuid, text, jsonb) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.apply_part_patch(uuid, jsonb) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.approve_contribution(uuid, uuid, text, jsonb) FROM authenticated;
