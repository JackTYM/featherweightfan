CREATE TABLE "part_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"part_id" uuid NOT NULL,
	"user_id" uuid,
	"r2_key" text NOT NULL,
	"credit" text,
	"credit_url" text,
	"approved_at" timestamp with time zone,
	"approved_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "part_photos_r2_key_unique" UNIQUE("r2_key")
);
--> statement-breakpoint
ALTER TABLE "part_photos" ADD CONSTRAINT "part_photos_part_id_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."parts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "part_photos_part_idx" ON "part_photos" USING btree ("part_id");--> statement-breakpoint
ALTER TABLE part_photos ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON part_photos FROM authenticated;
--> statement-breakpoint
-- Openly licensed photos from Wikimedia Commons; the files are already in R2 under commons/.
INSERT INTO part_photos (part_id, r2_key, credit, credit_url, approved_at)
SELECT p.id, x.r2_key, x.credit, 'https://commons.wikimedia.org/wiki/File:' || x.file, now()
FROM (VALUES
  ('35931',  'commons/adjustable-hemmer.jpg',  'TrudiJ, CC BY-SA 4.0',      'Singer_Adjustable_Hemmer_Attachment.jpg'),
  ('36865',  'commons/edge-stitcher.jpg',      'TrudiJ, CC BY-SA 4.0',      'Singer_Edge_Stitcher_Attachment.jpg'),
  ('120598', 'commons/ruffler.jpg',            'TrudiJ, CC BY-SA 4.0',      'Singer_Ruffler_Attachment.jpg'),
  ('160985', 'commons/zigzagger-160985.jpg',   'Txinviolet, public domain', 'Singer.Zigzagger.160985.kit.jpg')
) AS x(part_number, r2_key, credit, file)
JOIN parts p ON p.part_number = x.part_number;
