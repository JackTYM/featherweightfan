-- Chart rows -> parts. Identity is the (source, external_id) pair in part_sources. Admin-locked fields are never overwritten.
CREATE OR REPLACE FUNCTION public.upsert_chart_parts(p_source text, p_items jsonb) RETURNS jsonb
LANGUAGE plpgsql AS $$
DECLARE
  i record;
  v_part uuid;
  v_added int := 0;
  v_updated int := 0;
BEGIN
  FOR i IN
    SELECT * FROM jsonb_to_recordset(p_items)
      AS x(external_id text, url text, part_number text, alt_part_numbers text[], name text, categories category[], rarity rarity)
  LOOP
    SELECT ps.part_id INTO v_part FROM part_sources ps
     WHERE ps.source = p_source AND ps.external_id = i.external_id LIMIT 1;
    IF v_part IS NULL THEN
      INSERT INTO parts (part_number, alt_part_numbers, name, categories, rarity)
      VALUES (i.part_number, coalesce(i.alt_part_numbers, '{}'), i.name, coalesce(i.categories, '{}'), i.rarity)
      RETURNING id INTO v_part;
      v_added := v_added + 1;
    ELSE
      UPDATE parts p SET
        part_number      = CASE WHEN 'part_number'      = ANY(p.admin_locked_fields) THEN p.part_number      ELSE i.part_number END,
        alt_part_numbers = CASE WHEN 'alt_part_numbers' = ANY(p.admin_locked_fields) THEN p.alt_part_numbers ELSE coalesce(i.alt_part_numbers, '{}') END,
        name             = CASE WHEN 'name'             = ANY(p.admin_locked_fields) THEN p.name             ELSE i.name END,
        categories       = CASE WHEN 'categories'       = ANY(p.admin_locked_fields) THEN p.categories       ELSE coalesce(i.categories, '{}') END,
        rarity           = CASE WHEN 'rarity'           = ANY(p.admin_locked_fields) THEN p.rarity           ELSE coalesce(i.rarity, p.rarity) END
      WHERE p.id = v_part;
      v_updated := v_updated + 1;
    END IF;
    INSERT INTO part_sources (part_id, source, external_id, url, last_seen_at)
    VALUES (v_part, p_source, i.external_id, i.url, now())
    ON CONFLICT (part_id, source, external_id) DO UPDATE SET url = EXCLUDED.url, last_seen_at = now();
  END LOOP;
  RETURN jsonb_build_object('added', v_added, 'updated', v_updated);
END $$;
--> statement-breakpoint

-- Retail listings -> part_sources, matched on Singer part numbers. Unmatched listings are ignored.
CREATE OR REPLACE FUNCTION public.attach_price_sources(p_source text, p_items jsonb) RETURNS jsonb
LANGUAGE plpgsql AS $$
DECLARE
  v_linked int;
BEGIN
  WITH items AS (
    SELECT * FROM jsonb_to_recordset(p_items)
      AS x(external_id text, url text, part_numbers text[], retail_price numeric, currency text)
  ), matches AS (
    SELECT DISTINCT p.id AS part_id, i.external_id, i.url, i.retail_price, coalesce(i.currency, 'USD') AS currency
    FROM items i
    JOIN parts p ON p.part_number = ANY(i.part_numbers) OR p.alt_part_numbers && i.part_numbers
  )
  INSERT INTO part_sources (part_id, source, external_id, url, retail_price, currency, last_seen_at)
  SELECT part_id, p_source, external_id, url, retail_price, currency, now() FROM matches
  ON CONFLICT (part_id, source, external_id) DO UPDATE
    SET url = EXCLUDED.url, retail_price = EXCLUDED.retail_price, currency = EXCLUDED.currency, last_seen_at = now();
  GET DIAGNOSTICS v_linked = ROW_COUNT;
  RETURN jsonb_build_object('linked', v_linked);
END $$;
--> statement-breakpoint

REVOKE EXECUTE ON FUNCTION public.upsert_chart_parts(text, jsonb) FROM PUBLIC;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.attach_price_sources(text, jsonb) FROM PUBLIC;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.upsert_chart_parts(text, jsonb) FROM authenticated;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.attach_price_sources(text, jsonb) FROM authenticated;
