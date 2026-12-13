CREATE TABLE "song_lyrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"song_id" text NOT NULL,
	"provider" text NOT NULL,
	"sync_level" text NOT NULL,
	"title" text,
	"artist" text,
	"album" text,
	"duration" integer,
	"isrc" text,
	"plain" text,
	"timed" jsonb,
	"match_score" double precision,
	"result_count" integer,
	"response_time_ms" integer,
	"tier" text,
	"mode" text,
	"is_partial" boolean DEFAULT false NOT NULL,
	"fetched_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "song_lyrics_song_id_unique" UNIQUE("song_id"),
	CONSTRAINT "song_lyrics_song_id_song_songId_fk" FOREIGN KEY ("song_id") REFERENCES "public"."song"("songId") ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX "idx_song_lyrics_provider" ON "song_lyrics" USING btree ("provider");
