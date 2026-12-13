CREATE TABLE "song_lyrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"song_id" text NOT NULL,
	"provider" text NOT NULL,
	"sync_level" text NOT NULL,
	"plain" text,
	"timed" jsonb,
	"is_partial" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "song_lyrics_song_id_unique" UNIQUE("song_id")
);
--> statement-breakpoint
ALTER TABLE "song_lyrics" ADD CONSTRAINT "song_lyrics_song_id_song_songId_fk" FOREIGN KEY ("song_id") REFERENCES "public"."song"("songId") ON DELETE cascade ON UPDATE no action;