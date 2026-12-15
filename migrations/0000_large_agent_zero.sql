CREATE TABLE `faqs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`question` text NOT NULL,
	`answer` text NOT NULL,
	`category` text DEFAULT 'general' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_published` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE `product_catalog` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`aliases` text DEFAULT '[]' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_catalog_slug_unique` ON `product_catalog` (`slug`);--> statement-breakpoint
CREATE TABLE `vendor_links` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`vendor_id` integer NOT NULL,
	`kind` text NOT NULL,
	`label` text NOT NULL,
	`url` text NOT NULL,
	`access_password` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `vendor_links_vendor_id_idx` ON `vendor_links` (`vendor_id`);--> statement-breakpoint
CREATE TABLE `vendor_price_lists` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`vendor_id` integer NOT NULL,
	`region_code` text NOT NULL,
	`title` text NOT NULL,
	`currency` text DEFAULT 'USD' NOT NULL,
	`is_primary` integer DEFAULT true NOT NULL,
	`shipping_summary` text DEFAULT '[]' NOT NULL,
	`notes` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `vendor_price_lists_vendor_id_idx` ON `vendor_price_lists` (`vendor_id`);--> statement-breakpoint
CREATE TABLE `vendor_prices` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`price_list_id` integer NOT NULL,
	`catalog_item_id` integer,
	`custom_label` text,
	`value_type` text NOT NULL,
	`amount_min` real,
	`amount_max` real,
	`display_price` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`price_list_id`) REFERENCES `vendor_price_lists`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`catalog_item_id`) REFERENCES `product_catalog`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `vendor_prices_price_list_id_idx` ON `vendor_prices` (`price_list_id`);--> statement-breakpoint
CREATE INDEX `vendor_prices_catalog_item_id_idx` ON `vendor_prices` (`catalog_item_id`);--> statement-breakpoint
CREATE TABLE `vendors` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`ships_to_argentina` integer DEFAULT true NOT NULL,
	`has_free_shipping` integer DEFAULT false NOT NULL,
	`special_shipping_badge` text,
	`special_shipping_details` text,
	`notes` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vendors_slug_unique` ON `vendors` (`slug`);