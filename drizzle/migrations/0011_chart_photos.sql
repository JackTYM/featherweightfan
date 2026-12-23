-- As in 0004, plus image_url.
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
      AS x(external_id text, url text, image_url text, part_number text, alt_part_numbers text[], name text, categories category[], rarity rarity)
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
    INSERT INTO part_sources (part_id, source, external_id, url, image_url, last_seen_at)
    VALUES (v_part, p_source, i.external_id, i.url, i.image_url, now())
    ON CONFLICT (part_id, source, external_id) DO UPDATE SET url = EXCLUDED.url, image_url = EXCLUDED.image_url, last_seen_at = now();
  END LOOP;
  RETURN jsonb_build_object('added', v_added, 'updated', v_updated);
END $$;
--> statement-breakpoint
-- The shop photos to show for a part: listing photos used for this part alone, else the identification chart's
-- (small, but of the right item), else listing photos shared with other parts.
CREATE VIEW public.part_shop_photos AS
WITH ranked AS (
  SELECT s.part_id, s.source, s.external_id, s.image_url, s.url,
         CASE WHEN s.source = 'featherweight-shop-chart' THEN 2
              WHEN EXISTS (SELECT 1 FROM part_sources o WHERE o.image_url = s.image_url AND o.part_id <> s.part_id) THEN 3
              ELSE 1 END AS rank
  FROM part_sources s WHERE s.image_url IS NOT NULL
)
SELECT part_id, source, external_id, image_url, url FROM ranked r
WHERE rank = (SELECT min(rank) FROM ranked b WHERE b.part_id = r.part_id);
--> statement-breakpoint
REVOKE ALL ON public.part_shop_photos FROM authenticated;
