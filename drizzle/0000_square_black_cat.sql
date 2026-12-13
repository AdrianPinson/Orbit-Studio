CREATE TABLE `workspace` (
	`owner` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`body` text NOT NULL,
	`updated` integer NOT NULL
);
