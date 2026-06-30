CREATE TABLE `accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`opening_balance` integer NOT NULL,
	`currency` text DEFAULT 'INR' NOT NULL,
	`icon` text,
	`color` text,
	`is_archived` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "accounts_type_chk" CHECK(type IN ('bank', 'cash', 'wallet', 'card', 'investment'))
);
--> statement-breakpoint
CREATE TABLE `attachments` (
	`id` text PRIMARY KEY NOT NULL,
	`transaction_id` text NOT NULL,
	`uri` text NOT NULL,
	`kind` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `budgets` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text NOT NULL,
	`month` text NOT NULL,
	`limit_amount` integer NOT NULL,
	`rollover_in` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `budgets_cat_month_uq` ON `budgets` (`category_id`,`month`);--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`icon` text,
	`color` text,
	`parent_id` text,
	`is_preset` integer DEFAULT false NOT NULL,
	`default_budget` integer,
	`rollover_enabled` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_archived` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`parent_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "categories_kind_chk" CHECK(kind IN ('expense', 'income'))
);
--> statement-breakpoint
CREATE INDEX `categories_parent_idx` ON `categories` (`parent_id`);--> statement-breakpoint
CREATE TABLE `goal_contributions` (
	`id` text PRIMARY KEY NOT NULL,
	`goal_id` text NOT NULL,
	`amount` integer NOT NULL,
	`occurred_at` integer NOT NULL,
	`source` text DEFAULT 'manual' NOT NULL,
	`transaction_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`goal_id`) REFERENCES `goals`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "contrib_source_chk" CHECK(source IN ('manual', 'auto', 'sweep'))
);
--> statement-breakpoint
CREATE INDEX `contrib_goal_idx` ON `goal_contributions` (`goal_id`);--> statement-breakpoint
CREATE TABLE `goals` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`target_amount` integer NOT NULL,
	`target_date` integer,
	`monthly_contribution` integer,
	`image_uri` text,
	`logo_uri` text,
	`model_uri` text,
	`color` text,
	`priority` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`meta` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "goals_kind_chk" CHECK(kind IN ('car', 'home', 'travel', 'gadget', 'emergency', 'custom')),
	CONSTRAINT "goals_status_chk" CHECK(status IN ('active', 'achieved', 'paused'))
);
--> statement-breakpoint
CREATE TABLE `loan_schedule` (
	`id` text PRIMARY KEY NOT NULL,
	`loan_id` text NOT NULL,
	`installment_no` integer NOT NULL,
	`due_date` integer NOT NULL,
	`principal_part` integer NOT NULL,
	`interest_part` integer NOT NULL,
	`emi_amount` integer NOT NULL,
	`outstanding_after` integer NOT NULL,
	`status` text DEFAULT 'due' NOT NULL,
	`paid_at` integer,
	`transaction_id` text,
	FOREIGN KEY (`loan_id`) REFERENCES `loans`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "schedule_status_chk" CHECK(status IN ('due', 'paid', 'prepaid', 'skipped'))
);
--> statement-breakpoint
CREATE INDEX `schedule_loan_idx` ON `loan_schedule` (`loan_id`);--> statement-breakpoint
CREATE TABLE `loans` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`lender` text,
	`principal` integer NOT NULL,
	`annual_rate` integer NOT NULL,
	`tenure_months` integer NOT NULL,
	`method` text NOT NULL,
	`start_date` integer NOT NULL,
	`emi_amount` integer NOT NULL,
	`emi_day` integer,
	`account_id` text,
	`status` text DEFAULT 'active' NOT NULL,
	`image_uri` text,
	`logo_uri` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "loans_method_chk" CHECK(method IN ('reducing', 'flat')),
	CONSTRAINT "loans_status_chk" CHECK(status IN ('active', 'closed'))
);
--> statement-breakpoint
CREATE TABLE `recurring_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`account_id` text NOT NULL,
	`category_id` text,
	`note` text,
	`frequency` text NOT NULL,
	`interval` integer DEFAULT 1 NOT NULL,
	`day_of_month` integer,
	`weekday` integer,
	`start_date` integer NOT NULL,
	`end_date` integer,
	`next_run_at` integer NOT NULL,
	`last_run_at` integer,
	`auto_post` integer DEFAULT false NOT NULL,
	`remind` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "recurring_type_chk" CHECK(type IN ('income', 'expense', 'transfer')),
	CONSTRAINT "recurring_freq_chk" CHECK(frequency IN ('daily', 'weekly', 'monthly', 'yearly'))
);
--> statement-breakpoint
CREATE INDEX `recurring_next_run_idx` ON `recurring_rules` (`next_run_at`);--> statement-breakpoint
CREATE TABLE `tags` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`color` text
);
--> statement-breakpoint
CREATE TABLE `transaction_tags` (
	`transaction_id` text NOT NULL,
	`tag_id` text NOT NULL,
	PRIMARY KEY(`transaction_id`, `tag_id`),
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`account_id` text NOT NULL,
	`to_account_id` text,
	`category_id` text,
	`note` text,
	`merchant` text,
	`occurred_at` integer NOT NULL,
	`recurring_id` text,
	`receipt_uri` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`to_account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`recurring_id`) REFERENCES `recurring_rules`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "txn_type_chk" CHECK(type IN ('income', 'expense', 'transfer'))
);
--> statement-breakpoint
CREATE INDEX `txn_occurred_idx` ON `transactions` (`occurred_at`);--> statement-breakpoint
CREATE INDEX `txn_category_idx` ON `transactions` (`category_id`);--> statement-breakpoint
CREATE INDEX `txn_account_idx` ON `transactions` (`account_id`);