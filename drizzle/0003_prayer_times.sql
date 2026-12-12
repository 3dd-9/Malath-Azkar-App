ALTER TABLE `pushSubscriptions` ADD `prayers` varchar(40);--> statement-breakpoint
ALTER TABLE `pushSubscriptions` ADD `fajrVariant` tinyint DEFAULT 2 NOT NULL;--> statement-breakpoint
ALTER TABLE `pushSubscriptions` ADD `prayerLead` tinyint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `pushSubscriptions` ADD `lastPrayerKey` varchar(32);--> statement-breakpoint
ALTER TABLE `pushSubscriptions` ADD `prayerClaimToken` varchar(24);--> statement-breakpoint
CREATE INDEX `push_prayer_idx` ON `pushSubscriptions` (`prayerLead`,`fajrVariant`);