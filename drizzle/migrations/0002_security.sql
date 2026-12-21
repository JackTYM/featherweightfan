-- Security migration: RLS, grants, updated_at triggers (Task 5)
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER entries_set_updated_at BEFORE UPDATE ON entries FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER parts_set_updated_at BEFORE UPDATE ON parts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'anonymous') THEN
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anonymous';
  END IF;
END $$;
--> statement-breakpoint
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE parts ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE part_sources ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE entries ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE entry_links ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE valuations ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE entry_photos ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE entry_documents ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE studio_collections ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE studio_collection_entries ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE wishlist_items ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE part_contributions ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
GRANT SELECT ON profiles TO authenticated;
--> statement-breakpoint
GRANT INSERT (username, display_name) ON profiles TO authenticated;
--> statement-breakpoint
GRANT UPDATE (username, display_name, avatar_url, bio, is_public) ON profiles TO authenticated;
--> statement-breakpoint
CREATE POLICY profiles_select_own ON profiles FOR SELECT TO authenticated
  USING (id = (SELECT public.current_owner_id()));
--> statement-breakpoint
CREATE POLICY profiles_insert_own ON profiles FOR INSERT TO authenticated
  WITH CHECK (id = (SELECT public.current_owner_id()));
--> statement-breakpoint
CREATE POLICY profiles_update_own ON profiles FOR UPDATE TO authenticated
  USING (id = (SELECT public.current_owner_id()))
  WITH CHECK (id = (SELECT public.current_owner_id()));
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON
  entries, entry_links, valuations, entry_photos, entry_documents,
  studio_collections, studio_collection_entries, wishlist_items
TO authenticated;
--> statement-breakpoint
CREATE POLICY entries_owner ON entries FOR ALL TO authenticated
  USING (user_id = (SELECT public.current_owner_id()))
  WITH CHECK (user_id = (SELECT public.current_owner_id()));
--> statement-breakpoint
CREATE POLICY valuations_owner ON valuations FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM entries e WHERE e.id = valuations.entry_id AND e.user_id = (SELECT public.current_owner_id())))
  WITH CHECK (EXISTS (SELECT 1 FROM entries e WHERE e.id = valuations.entry_id AND e.user_id = (SELECT public.current_owner_id())));
--> statement-breakpoint
CREATE POLICY entry_photos_owner ON entry_photos FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM entries e WHERE e.id = entry_photos.entry_id AND e.user_id = (SELECT public.current_owner_id())))
  WITH CHECK (
    EXISTS (SELECT 1 FROM entries e WHERE e.id = entry_photos.entry_id AND e.user_id = (SELECT public.current_owner_id()))
    AND entry_photos.r2_key LIKE ((SELECT public.current_owner_id())::text || '/%')
  );
--> statement-breakpoint
CREATE POLICY entry_documents_owner ON entry_documents FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM entries e WHERE e.id = entry_documents.entry_id AND e.user_id = (SELECT public.current_owner_id())))
  WITH CHECK (
    EXISTS (SELECT 1 FROM entries e WHERE e.id = entry_documents.entry_id AND e.user_id = (SELECT public.current_owner_id()))
    AND entry_documents.r2_key LIKE ((SELECT public.current_owner_id())::text || '/%')
  );
--> statement-breakpoint
CREATE POLICY entry_links_owner ON entry_links FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM entries e WHERE e.id = entry_links.entry_id AND e.user_id = (SELECT public.current_owner_id())))
  WITH CHECK (
    EXISTS (SELECT 1 FROM entries e WHERE e.id = entry_links.entry_id AND e.user_id = (SELECT public.current_owner_id()))
    AND EXISTS (SELECT 1 FROM entries e WHERE e.id = entry_links.linked_entry_id AND e.user_id = (SELECT public.current_owner_id()))
  );
--> statement-breakpoint
CREATE POLICY studio_collections_owner ON studio_collections FOR ALL TO authenticated
  USING (user_id = (SELECT public.current_owner_id()))
  WITH CHECK (user_id = (SELECT public.current_owner_id()));
--> statement-breakpoint
CREATE POLICY studio_collection_entries_owner ON studio_collection_entries FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM studio_collections c WHERE c.id = studio_collection_entries.collection_id AND c.user_id = (SELECT public.current_owner_id())))
  WITH CHECK (
    EXISTS (SELECT 1 FROM studio_collections c WHERE c.id = studio_collection_entries.collection_id AND c.user_id = (SELECT public.current_owner_id()))
    AND EXISTS (SELECT 1 FROM entries e WHERE e.id = studio_collection_entries.entry_id AND e.user_id = (SELECT public.current_owner_id()))
  );
--> statement-breakpoint
CREATE POLICY wishlist_items_owner ON wishlist_items FOR ALL TO authenticated
  USING (user_id = (SELECT public.current_owner_id()))
  WITH CHECK (user_id = (SELECT public.current_owner_id()));
--> statement-breakpoint
GRANT SELECT ON part_contributions TO authenticated;
--> statement-breakpoint
GRANT INSERT (part_id, proposed, note) ON part_contributions TO authenticated;
--> statement-breakpoint
CREATE POLICY part_contributions_select_own ON part_contributions FOR SELECT TO authenticated
  USING (user_id = (SELECT public.current_owner_id()));
--> statement-breakpoint
CREATE POLICY part_contributions_insert_own ON part_contributions FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT public.current_owner_id()) AND status = 'pending');
