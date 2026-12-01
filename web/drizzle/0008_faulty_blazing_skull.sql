DROP INDEX "class_votes_post_id_user_id_index";--> statement-breakpoint
ALTER TABLE "class_posts" ADD COLUMN "multi" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "class_votes_post_id_user_id_choice_index" ON "class_votes" USING btree ("post_id","user_id","choice");