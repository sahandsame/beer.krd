CREATE TABLE "campaign_post" (
	"campaign" text NOT NULL,
	"n" integer NOT NULL,
	"posted_at" timestamp with time zone,
	"posted_by_id" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "campaign_post_campaign_n_pk" PRIMARY KEY("campaign","n")
);
--> statement-breakpoint
ALTER TABLE "campaign_post" ADD CONSTRAINT "campaign_post_posted_by_id_user_id_fk" FOREIGN KEY ("posted_by_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;