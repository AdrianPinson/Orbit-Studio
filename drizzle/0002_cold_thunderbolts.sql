CREATE TABLE `coaching` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`created` integer NOT NULL,
	`request` text NOT NULL,
	`result` text
);
--> statement-breakpoint
CREATE TABLE `discovery` (
	`id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL
);
