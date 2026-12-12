CREATE TABLE `azkar` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`content` text NOT NULL,
	`category` varchar(100) NOT NULL,
	`arabicCategory` varchar(100) NOT NULL,
	`repetitions` int NOT NULL DEFAULT 1,
	`hasNotification` tinyint NOT NULL DEFAULT 0,
	`notificationTime` varchar(5),
	`notificationDays` varchar(255) DEFAULT '0,1,2,3,4,5,6',
	`source` varchar(255),
	`benefits` text,
	`displayOrder` int NOT NULL DEFAULT 0,
	`isActive` tinyint NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `azkar_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`azkarId` int NOT NULL,
	`userId` int NOT NULL,
	`isEnabled` tinyint NOT NULL DEFAULT 1,
	`notificationTime` varchar(5) NOT NULL,
	`notificationDays` varchar(255) NOT NULL,
	`lastSentAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `usageLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`azkarId` int,
	`action` varchar(50) NOT NULL,
	`deviceInfo` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `usageLogs_id` PRIMARY KEY(`id`)
);
