-- Database-side limits so browser writes straight to PostgREST respect the app's own limits
-- (shared/entryDraft.ts, shared/contributions.ts, upload rules). Text columns not capped in the app
-- get generous ceilings. NULL passes every char_length check; NOT NULL columns keep their own rule.
ALTER TABLE entries ADD CONSTRAINT entries_name_len CHECK (char_length(name) BETWEEN 1 AND 200);
--> statement-breakpoint
ALTER TABLE entries ADD CONSTRAINT entries_part_number_len CHECK (char_length(part_number) <= 40);
--> statement-breakpoint
ALTER TABLE entries ADD CONSTRAINT entries_part_type_len CHECK (char_length(part_type) <= 200);
--> statement-breakpoint
ALTER TABLE entries ADD CONSTRAINT entries_description_len CHECK (char_length(description) <= 4000);
--> statement-breakpoint
ALTER TABLE entries ADD CONSTRAINT entries_compatibility_other_len CHECK (char_length(compatibility_other) <= 200);
--> statement-breakpoint
ALTER TABLE entries ADD CONSTRAINT entries_original_finish_len CHECK (char_length(original_finish) <= 200);
--> statement-breakpoint
ALTER TABLE entries ADD CONSTRAINT entries_additional_finish_len CHECK (char_length(additional_finish) <= 200);
--> statement-breakpoint
ALTER TABLE entries ADD CONSTRAINT entries_notes_len CHECK (char_length(notes) <= 4000);
--> statement-breakpoint
ALTER TABLE entries ADD CONSTRAINT entries_production_country_len CHECK (char_length(production_country) <= 100);
--> statement-breakpoint
ALTER TABLE entry_links ADD CONSTRAINT entry_links_note_len CHECK (char_length(note) <= 500);
--> statement-breakpoint
ALTER TABLE valuations ADD CONSTRAINT valuations_amount_range CHECK (amount >= 0 AND amount <= 10000000);
--> statement-breakpoint
ALTER TABLE valuations ADD CONSTRAINT valuations_currency_usd CHECK (currency = 'USD');
--> statement-breakpoint
ALTER TABLE valuations ADD CONSTRAINT valuations_note_len CHECK (char_length(note) <= 500);
--> statement-breakpoint
ALTER TABLE entry_photos ADD CONSTRAINT entry_photos_r2_key_safe CHECK (char_length(r2_key) <= 300 AND r2_key !~ '[%\\]');
--> statement-breakpoint
ALTER TABLE entry_photos ADD CONSTRAINT entry_photos_caption_len CHECK (char_length(caption) <= 500);
--> statement-breakpoint
ALTER TABLE entry_documents ADD CONSTRAINT entry_documents_r2_key_safe CHECK (char_length(r2_key) <= 300 AND r2_key !~ '[%\\]');
--> statement-breakpoint
ALTER TABLE entry_documents ADD CONSTRAINT entry_documents_filename_len CHECK (char_length(filename) <= 255);
--> statement-breakpoint
ALTER TABLE entry_documents ADD CONSTRAINT entry_documents_mime_len CHECK (char_length(mime) <= 100);
--> statement-breakpoint
ALTER TABLE entry_documents ADD CONSTRAINT entry_documents_size_range CHECK (size_bytes BETWEEN 1 AND 26214400);
--> statement-breakpoint
ALTER TABLE studio_collections ADD CONSTRAINT studio_collections_name_len CHECK (char_length(name) BETWEEN 1 AND 200);
--> statement-breakpoint
ALTER TABLE studio_collections ADD CONSTRAINT studio_collections_description_len CHECK (char_length(description) <= 2000);
--> statement-breakpoint
ALTER TABLE wishlist_items ADD CONSTRAINT wishlist_items_name_len CHECK (char_length(name) BETWEEN 1 AND 200);
--> statement-breakpoint
ALTER TABLE wishlist_items ADD CONSTRAINT wishlist_items_part_number_len CHECK (char_length(part_number) <= 40);
--> statement-breakpoint
ALTER TABLE wishlist_items ADD CONSTRAINT wishlist_items_notes_len CHECK (char_length(notes) <= 2000);
--> statement-breakpoint
ALTER TABLE wishlist_items ADD CONSTRAINT wishlist_items_priority_range CHECK (priority BETWEEN 1 AND 3);
--> statement-breakpoint
ALTER TABLE wishlist_items ADD CONSTRAINT wishlist_items_target_price_range CHECK (target_price >= 0 AND target_price <= 10000000);
--> statement-breakpoint
ALTER TABLE profiles ADD CONSTRAINT profiles_display_name_len CHECK (char_length(display_name) BETWEEN 1 AND 100);
--> statement-breakpoint
ALTER TABLE profiles ADD CONSTRAINT profiles_bio_len CHECK (char_length(bio) <= 1000);
--> statement-breakpoint
ALTER TABLE profiles ADD CONSTRAINT profiles_avatar_url_len CHECK (char_length(avatar_url) <= 500);
--> statement-breakpoint
ALTER TABLE part_contributions ADD CONSTRAINT part_contributions_note_len CHECK (char_length(note) <= 2000);
--> statement-breakpoint
ALTER TABLE part_contributions ADD CONSTRAINT part_contributions_proposed_size CHECK (pg_column_size(proposed) < 20000);
--> statement-breakpoint
-- current_owner_id: pin search_path to pg_catalog (+ auth) so a SECURITY DEFINER body cannot be hijacked via public.
CREATE OR REPLACE FUNCTION public.current_owner_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, auth
AS $$ SELECT (auth.user_id())::uuid; $$;
