ALTER TABLE "part_sources" ADD COLUMN "image_url" text;--> statement-breakpoint
ALTER TABLE part_sources ADD CONSTRAINT part_sources_image_url_https CHECK (image_url LIKE 'https://%');
--> statement-breakpoint
-- As in 0008, plus image_url.
CREATE OR REPLACE FUNCTION public.attach_shop_listings(p_source text, p_rows jsonb) RETURNS jsonb
LANGUAGE plpgsql AS $$
DECLARE
  v_linked int;
BEGIN
  INSERT INTO part_sources (part_id, source, external_id, url, title, image_url, variants, retail_price, last_seen_at)
  SELECT part_id, p_source, external_id, url, title, image_url, variants, retail_price, now()
  FROM jsonb_to_recordset(p_rows)
    AS x(part_id uuid, external_id text, url text, title text, image_url text, variants jsonb, retail_price numeric)
  ON CONFLICT (part_id, source, external_id) DO UPDATE
    SET url = EXCLUDED.url, title = EXCLUDED.title, image_url = EXCLUDED.image_url, variants = EXCLUDED.variants,
        retail_price = EXCLUDED.retail_price, last_seen_at = now();
  GET DIAGNOSTICS v_linked = ROW_COUNT;

  UPDATE parts p SET compatibility = x.machines
  FROM jsonb_to_recordset(p_rows) AS x(part_id uuid, machines machine[])
  WHERE p.id = x.part_id AND cardinality(x.machines) > 0
    AND p.compatibility IS DISTINCT FROM x.machines
    AND NOT 'compatibility' = ANY(p.admin_locked_fields);

  RETURN jsonb_build_object('linked', v_linked);
END $$;
