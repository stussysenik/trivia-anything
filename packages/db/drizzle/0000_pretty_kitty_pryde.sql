CREATE TABLE `messages` (
	`id` text PRIMARY KEY NOT NULL,
	`round_id` text,
	`player_id` text,
	`name` text,
	`kind` text NOT NULL,
	`text` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `messages_created_idx` ON `messages` (`created_at`);--> statement-breakpoint
CREATE TABLE `players` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`name_key` text NOT NULL,
	`token_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	`points` integer DEFAULT 0 NOT NULL,
	`wins` integer DEFAULT 0 NOT NULL,
	`rounds` integer DEFAULT 0 NOT NULL,
	`fastest_ms` integer,
	`streak` integer DEFAULT 0 NOT NULL,
	`best_streak` integer DEFAULT 0 NOT NULL,
	`last_win_at` integer,
	`last_seen_at` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `players_name_key_idx` ON `players` (`name_key`);--> statement-breakpoint
CREATE INDEX `players_points_idx` ON `players` (`points`);--> statement-breakpoint
CREATE INDEX `players_token_idx` ON `players` (`token_hash`);--> statement-breakpoint
CREATE TABLE `questions` (
	`id` text PRIMARY KEY NOT NULL,
	`category` text NOT NULL,
	`prompt` text NOT NULL,
	`answer` text NOT NULL,
	`accepted` text DEFAULT '[]' NOT NULL,
	`source` text,
	`image_url` text,
	`plays` integer DEFAULT 0 NOT NULL,
	`solves` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `questions_category_idx` ON `questions` (`category`);--> statement-breakpoint
CREATE TABLE `reports` (
	`id` text PRIMARY KEY NOT NULL,
	`round_id` text,
	`player_id` text,
	`target_name` text,
	`note` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `reports_created_idx` ON `reports` (`created_at`);--> statement-breakpoint
CREATE TABLE `rounds` (
	`id` text PRIMARY KEY NOT NULL,
	`number` integer DEFAULT 0 NOT NULL,
	`question_id` text NOT NULL,
	`started_at` integer NOT NULL,
	`ended_at` integer NOT NULL,
	`outcome` text NOT NULL,
	`winner_id` text,
	`winner_name` text,
	`elapsed_ms` integer,
	`hints` integer DEFAULT 0 NOT NULL,
	`points` integer DEFAULT 0 NOT NULL,
	`streak_bonus` integer DEFAULT 0 NOT NULL,
	`online` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `rounds_started_idx` ON `rounds` (`started_at`);--> statement-breakpoint
CREATE INDEX `rounds_winner_idx` ON `rounds` (`winner_id`);--> statement-breakpoint
CREATE INDEX `rounds_question_idx` ON `rounds` (`question_id`);--> statement-breakpoint
CREATE TABLE `votes` (
	`id` text PRIMARY KEY NOT NULL,
	`round_id` text NOT NULL,
	`player_id` text NOT NULL,
	`value` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `votes_round_player_idx` ON `votes` (`round_id`,`player_id`);