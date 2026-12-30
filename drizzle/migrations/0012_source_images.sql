CREATE TABLE "source_images" (
	"url" text PRIMARY KEY NOT NULL,
	"r2_key" text NOT NULL,
	"copied_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE source_images ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON source_images FROM authenticated;
--> statement-breakpoint
-- As in 0011, plus the key of our copy.
CREATE OR REPLACE VIEW public.part_shop_photos AS
WITH ranked AS (
  SELECT s.part_id, s.source, s.external_id, s.image_url, s.url,
         CASE WHEN s.source = 'featherweight-shop-chart' THEN 2
              WHEN EXISTS (SELECT 1 FROM part_sources o WHERE o.image_url = s.image_url AND o.part_id <> s.part_id) THEN 3
              ELSE 1 END AS rank
  FROM part_sources s WHERE s.image_url IS NOT NULL
)
SELECT r.part_id, r.source, r.external_id, r.image_url, r.url, i.r2_key FROM ranked r
LEFT JOIN source_images i ON i.url = r.image_url
WHERE r.rank = (SELECT min(rank) FROM ranked b WHERE b.part_id = r.part_id);
