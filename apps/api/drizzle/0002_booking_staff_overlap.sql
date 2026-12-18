CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "bookings"
ADD CONSTRAINT "bookings_staff_no_active_overlap"
EXCLUDE USING gist (
	"business_id" WITH =,
	"staff_user_id" WITH =,
	tstzrange("starts_at", "ends_at", '[)') WITH &&
)
WHERE ("status" IN ('held', 'confirmed'));
