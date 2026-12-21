CREATE TYPE "public"."category" AS ENUM('Common Basic', 'Individual Spare', 'Fashion Aid', 'Embroidery', 'Mechanical', 'Collectable', 'Accessory', 'Set');--> statement-breakpoint
CREATE TYPE "public"."contribution_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."machine" AS ENUM('221', '221K', '221J', '222K');--> statement-breakpoint
CREATE TYPE "public"."rarity" AS ENUM('Available', 'Common', 'Uncommon', 'Scarce', 'Very Scarce', 'Exceptional');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('user', 'admin');--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT public.current_owner_id() NOT NULL,
	"username" text NOT NULL,
	"display_name" text NOT NULL,
	"avatar_url" text,
	"bio" text,
	"is_public" boolean DEFAULT false NOT NULL,
	"role" "user_role" DEFAULT 'user' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_username_unique" UNIQUE("username"),
	CONSTRAINT "profiles_username_format" CHECK ("profiles"."username" ~ '^[a-z0-9-]{3,30}$')
);
--> statement-breakpoint
CREATE TABLE "part_sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"part_id" uuid NOT NULL,
	"source" text NOT NULL,
	"external_id" text NOT NULL,
	"url" text NOT NULL,
	"retail_price" numeric(10, 2),
	"currency" text DEFAULT 'USD' NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"part_number" text,
	"alt_part_numbers" text[] DEFAULT '{}'::text[] NOT NULL,
	"name" text NOT NULL,
	"categories" "category"[] DEFAULT '{}' NOT NULL,
	"description" text,
	"compatibility" "machine"[] DEFAULT '{}' NOT NULL,
	"compatibility_other" text,
	"original_finish" text,
	"production_country" text,
	"rarity" "rarity",
	"admin_locked_fields" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid DEFAULT public.current_owner_id() NOT NULL,
	"part_id" uuid,
	"part_number" text,
	"name" text NOT NULL,
	"part_type" text,
	"categories" "category"[] DEFAULT '{}' NOT NULL,
	"description" text,
	"compatibility" "machine"[] DEFAULT '{}' NOT NULL,
	"compatibility_other" text,
	"original_finish" text,
	"additional_finish" text,
	"notes" text,
	"rarity" "rarity",
	"with_original_box" boolean DEFAULT false NOT NULL,
	"production_country" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "entry_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entry_id" uuid NOT NULL,
	"r2_key" text NOT NULL,
	"filename" text NOT NULL,
	"mime" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "entry_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entry_id" uuid NOT NULL,
	"linked_entry_id" uuid NOT NULL,
	"note" text,
	CONSTRAINT "entry_links_pair_uq" UNIQUE("entry_id","linked_entry_id"),
	CONSTRAINT "entry_links_not_self" CHECK ("entry_links"."entry_id" <> "entry_links"."linked_entry_id")
);
--> statement-breakpoint
CREATE TABLE "entry_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entry_id" uuid NOT NULL,
	"r2_key" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"caption" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "valuations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entry_id" uuid NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"currency" text DEFAULT 'USD' NOT NULL,
	"valued_on" date NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "studio_collection_entries" (
	"collection_id" uuid NOT NULL,
	"entry_id" uuid NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "studio_collection_entries_collection_id_entry_id_pk" PRIMARY KEY("collection_id","entry_id")
);
--> statement-breakpoint
CREATE TABLE "studio_collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid DEFAULT public.current_owner_id() NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wishlist_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid DEFAULT public.current_owner_id() NOT NULL,
	"part_id" uuid,
	"name" text NOT NULL,
	"part_number" text,
	"target_price" numeric(10, 2),
	"notes" text,
	"priority" integer DEFAULT 2 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "part_contributions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid DEFAULT public.current_owner_id() NOT NULL,
	"part_id" uuid,
	"proposed" jsonb NOT NULL,
	"note" text,
	"status" "contribution_status" DEFAULT 'pending' NOT NULL,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"review_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "part_sources" ADD CONSTRAINT "part_sources_part_id_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."parts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_part_id_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."parts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_documents" ADD CONSTRAINT "entry_documents_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_links" ADD CONSTRAINT "entry_links_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_links" ADD CONSTRAINT "entry_links_linked_entry_id_entries_id_fk" FOREIGN KEY ("linked_entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_photos" ADD CONSTRAINT "entry_photos_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "valuations" ADD CONSTRAINT "valuations_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "studio_collection_entries" ADD CONSTRAINT "studio_collection_entries_collection_id_studio_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."studio_collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "studio_collection_entries" ADD CONSTRAINT "studio_collection_entries_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_part_id_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."parts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "part_contributions" ADD CONSTRAINT "part_contributions_part_id_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."parts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "part_sources_part_source_external_uq" ON "part_sources" USING btree ("part_id","source","external_id");--> statement-breakpoint
CREATE INDEX "part_sources_source_external_idx" ON "part_sources" USING btree ("source","external_id");--> statement-breakpoint
CREATE INDEX "parts_part_number_idx" ON "parts" USING btree ("part_number");--> statement-breakpoint
CREATE INDEX "parts_alt_part_numbers_idx" ON "parts" USING gin ("alt_part_numbers");--> statement-breakpoint
CREATE INDEX "entries_user_idx" ON "entries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "entry_documents_entry_idx" ON "entry_documents" USING btree ("entry_id");--> statement-breakpoint
CREATE INDEX "entry_photos_entry_idx" ON "entry_photos" USING btree ("entry_id");--> statement-breakpoint
CREATE INDEX "valuations_entry_idx" ON "valuations" USING btree ("entry_id");--> statement-breakpoint
CREATE INDEX "studio_collections_user_idx" ON "studio_collections" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "wishlist_items_user_idx" ON "wishlist_items" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "part_contributions_status_idx" ON "part_contributions" USING btree ("status");