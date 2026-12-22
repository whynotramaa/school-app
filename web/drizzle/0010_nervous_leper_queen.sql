CREATE INDEX "class_messages_section_id_subject_id_created_at_index" ON "class_messages" USING btree ("section_id","subject_id","created_at");--> statement-breakpoint
CREATE INDEX "staff_attendance_school_id_on_index" ON "staff_attendance" USING btree ("school_id","on");--> statement-breakpoint
CREATE INDEX "stops_route_id_position_index" ON "stops" USING btree ("route_id","position");--> statement-breakpoint
CREATE INDEX "student_leaves_school_id_student_id_index" ON "student_leaves" USING btree ("school_id","student_id");--> statement-breakpoint
CREATE INDEX "threads_school_id_staff_id_updated_at_index" ON "threads" USING btree ("school_id","staff_id","updated_at");--> statement-breakpoint
CREATE INDEX "trips_school_id_on_index" ON "trips" USING btree ("school_id","on");