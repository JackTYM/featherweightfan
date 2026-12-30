ALTER TABLE "wishlist_items" ADD COLUMN "photo_key" text;--> statement-breakpoint
-- Only a file in the owner's own folder.
ALTER TABLE wishlist_items ADD CONSTRAINT wishlist_items_photo_key_own CHECK (char_length(photo_key) <= 300 AND photo_key !~ '[%\\]' AND photo_key LIKE user_id::text || '/%');
