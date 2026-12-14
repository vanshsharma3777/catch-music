CREATE TABLE "play_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"song_id" text NOT NULL,
	"song_data" jsonb,
	"played_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recent_playlist" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"href" text NOT NULL,
	"name" text NOT NULL,
	"image" text,
	"visited_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "play_history" ADD CONSTRAINT "play_history_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recent_playlist" ADD CONSTRAINT "recent_playlist_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_play_history_user_played" ON "play_history" USING btree ("user_id","played_at");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_play_history_unique" ON "play_history" USING btree ("user_id","song_id");--> statement-breakpoint
CREATE INDEX "idx_recent_playlist_user_visited" ON "recent_playlist" USING btree ("user_id","visited_at");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_recent_playlist_unique" ON "recent_playlist" USING btree ("user_id","href");--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_rating_range" CHECK ("feedback"."rating" IS NULL OR ("feedback"."rating" BETWEEN 1 AND 5));