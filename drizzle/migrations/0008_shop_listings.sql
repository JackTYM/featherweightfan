ALTER TABLE "part_sources" ADD COLUMN "title" text;--> statement-breakpoint
ALTER TABLE "part_sources" ADD COLUMN "variants" jsonb;--> statement-breakpoint
-- The scraper now matches listings to parts itself, so this only writes. Replaces attach_price_sources.
CREATE FUNCTION public.attach_shop_listings(p_source text, p_rows jsonb) RETURNS jsonb
LANGUAGE plpgsql AS $$
DECLARE
  v_linked int;
BEGIN
  INSERT INTO part_sources (part_id, source, external_id, url, title, variants, retail_price, last_seen_at)
  SELECT part_id, p_source, external_id, url, title, variants, retail_price, now()
  FROM jsonb_to_recordset(p_rows)
    AS x(part_id uuid, external_id text, url text, title text, variants jsonb, retail_price numeric)
  ON CONFLICT (part_id, source, external_id) DO UPDATE
    SET url = EXCLUDED.url, title = EXCLUDED.title, variants = EXCLUDED.variants,
        retail_price = EXCLUDED.retail_price, last_seen_at = now();
  GET DIAGNOSTICS v_linked = ROW_COUNT;

  UPDATE parts p SET compatibility = x.machines
  FROM jsonb_to_recordset(p_rows) AS x(part_id uuid, machines machine[])
  WHERE p.id = x.part_id AND cardinality(x.machines) > 0
    AND p.compatibility IS DISTINCT FROM x.machines
    AND NOT 'compatibility' = ANY(p.admin_locked_fields);

  RETURN jsonb_build_object('linked', v_linked);
END $$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.attach_shop_listings(text, jsonb) FROM PUBLIC;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.attach_shop_listings(text, jsonb) FROM authenticated;
--> statement-breakpoint
DROP FUNCTION public.attach_price_sources(text, jsonb);
