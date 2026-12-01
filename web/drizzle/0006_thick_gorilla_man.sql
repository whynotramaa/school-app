ALTER TABLE "class_messages" ALTER COLUMN "body" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "class_messages" ADD COLUMN "attachments" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "class_messages" ADD COLUMN "post_id" uuid;--> statement-breakpoint
ALTER TABLE "class_posts" ADD COLUMN "in_chat" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "class_messages" ADD CONSTRAINT "class_messages_post_id_class_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."class_posts"("id") ON DELETE cascade ON UPDATE no action;