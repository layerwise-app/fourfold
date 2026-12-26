CREATE TABLE `rate_limits` (
	`key` text PRIMARY KEY,
	`period` integer NOT NULL,
	`count` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `rate_salts` (
	`day` text PRIMARY KEY,
	`salt` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `results` (
	`day` text NOT NULL,
	`id` text NOT NULL,
	`folds` integer NOT NULL,
	CONSTRAINT `results_pk` PRIMARY KEY(`day`, `id`)
);
