CREATE TABLE `pushSubscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`endpointHash` varchar(64) NOT NULL,
	`endpoint` text NOT NULL,
	`timezone` varchar(64) NOT NULL,
	`morningTime` varchar(5),
	`eveningTime` varchar(5),
	`sleepTime` varchar(5),
	`sentMorning` varchar(10),
	`sentEvening` varchar(10),
	`sentSleep` varchar(10),
	`claimToken` varchar(24),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `pushSubscriptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `pushSubscriptions_endpointHash_unique` UNIQUE(`endpointHash`)
);
--> statement-breakpoint
CREATE INDEX `push_morning_idx` ON `pushSubscriptions` (`timezone`,`morningTime`);--> statement-breakpoint
CREATE INDEX `push_evening_idx` ON `pushSubscriptions` (`timezone`,`eveningTime`);--> statement-breakpoint
CREATE INDEX `push_sleep_idx` ON `pushSubscriptions` (`timezone`,`sleepTime`);