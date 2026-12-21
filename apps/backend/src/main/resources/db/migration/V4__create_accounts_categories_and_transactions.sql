-- Extend users with default currency and timezone preferences for balances and analytics.
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS default_currency TEXT NOT NULL DEFAULT 'VND',
    ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'Asia/Ho_Chi_Minh';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'users_default_currency_chk'
          AND conrelid = 'users'::regclass
    ) THEN
        ALTER TABLE users
            ADD CONSTRAINT users_default_currency_chk
            CHECK (default_currency ~ '^[A-Z]{3}$');
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'users_timezone_nonempty_chk'
          AND conrelid = 'users'::regclass
    ) THEN
        ALTER TABLE users
            ADD CONSTRAINT users_timezone_nonempty_chk
            CHECK (length(trim(timezone)) > 0);
    END IF;
END $$;

-- User wallets / balance records (no bank name or account type stored).
CREATE TABLE bank_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL DEFAULT 'Main Balance',
    currency TEXT NOT NULL DEFAULT 'VND',
    initial_balance NUMERIC(15, 2) NOT NULL DEFAULT 0,
    current_balance NUMERIC(15, 2) NOT NULL DEFAULT 0,
    setup_method TEXT NOT NULL DEFAULT 'manual',
    is_default BOOLEAN NOT NULL DEFAULT false,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT bank_accounts_name_nonempty_chk CHECK (length(trim(name)) > 0),
    CONSTRAINT bank_accounts_currency_chk CHECK (currency ~ '^[A-Z]{3}$'),
    CONSTRAINT bank_accounts_setup_method_chk CHECK (
        setup_method IN ('scan_balance', 'import_statement', 'manual')
    )
);

CREATE INDEX bank_accounts_user_id_idx ON bank_accounts (user_id);
CREATE UNIQUE INDEX bank_accounts_user_default_uidx
    ON bank_accounts (user_id)
    WHERE is_default = true AND is_archived = false;

-- Balance scan & bank statement import batches (preview -> confirm -> undo).
CREATE TABLE balance_imports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    account_id UUID NOT NULL REFERENCES bank_accounts(id) ON DELETE CASCADE,
    import_type TEXT NOT NULL,
    file_name TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    imported_count INT NOT NULL DEFAULT 0,
    raw_summary JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT balance_imports_type_chk CHECK (
        import_type IN ('balance_screenshot', 'csv_statement', 'pdf_statement')
    ),
    CONSTRAINT balance_imports_status_chk CHECK (
        status IN ('pending', 'parsed', 'confirmed', 'failed')
    ),
    CONSTRAINT balance_imports_count_chk CHECK (imported_count >= 0)
);

CREATE INDEX balance_imports_user_created_idx ON balance_imports (user_id, created_at DESC);
CREATE INDEX balance_imports_account_id_idx ON balance_imports (account_id);

-- System default and user-defined income/expense categories.
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    icon TEXT,
    color TEXT,
    is_system BOOLEAN NOT NULL DEFAULT false,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT categories_name_nonempty_chk CHECK (length(trim(name)) > 0),
    CONSTRAINT categories_type_chk CHECK (type IN ('income', 'expense')),
    CONSTRAINT categories_system_owner_chk CHECK (
        (is_system = true AND user_id IS NULL) OR
        (is_system = false AND user_id IS NOT NULL)
    ),
    CONSTRAINT categories_no_self_parent_chk CHECK (parent_id IS NULL OR parent_id <> id)
);

CREATE INDEX categories_user_type_idx ON categories (user_id, type);
CREATE INDEX categories_parent_id_idx ON categories (parent_id) WHERE parent_id IS NOT NULL;
CREATE UNIQUE INDEX categories_system_type_name_uidx
    ON categories (type, lower(name))
    WHERE is_system = true AND is_archived = false;
CREATE UNIQUE INDEX categories_user_type_name_uidx
    ON categories (user_id, type, lower(name))
    WHERE is_system = false AND is_archived = false;

-- Merchant Category Code (MCC) to default system category mappings.
CREATE TABLE mcc_mappings (
    mcc_code TEXT PRIMARY KEY,
    default_category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    description TEXT NOT NULL,
    CONSTRAINT mcc_mappings_code_chk CHECK (mcc_code ~ '^[0-9]{4}$')
);

CREATE INDEX mcc_mappings_default_category_id_idx ON mcc_mappings (default_category_id);

-- Unified ledger for income, expense, and internal transfer transactions.
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    account_id UUID NOT NULL REFERENCES bank_accounts(id) ON DELETE RESTRICT,
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    import_batch_id UUID REFERENCES balance_imports(id) ON DELETE SET NULL,
    type TEXT NOT NULL,
    amount NUMERIC(15, 2) NOT NULL,
    currency TEXT NOT NULL DEFAULT 'VND',
    title TEXT,
    merchant_name TEXT,
    note TEXT,
    occurred_at TIMESTAMPTZ NOT NULL,
    source TEXT NOT NULL DEFAULT 'manual',
    external_ref TEXT,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT transactions_type_chk CHECK (type IN ('income', 'expense', 'transfer')),
    CONSTRAINT transactions_amount_positive_chk CHECK (amount > 0),
    CONSTRAINT transactions_currency_chk CHECK (currency ~ '^[A-Z]{3}$'),
    CONSTRAINT transactions_source_chk CHECK (
        source IN ('manual', 'import_statement', 'scan_balance', 'ai_chat', 'recurring')
    )
);

CREATE INDEX transactions_user_occurred_idx ON transactions (user_id, occurred_at DESC);
CREATE INDEX transactions_user_type_occurred_idx
    ON transactions (user_id, type, occurred_at DESC)
    WHERE deleted_at IS NULL;
CREATE INDEX transactions_user_category_occurred_idx
    ON transactions (user_id, category_id, occurred_at DESC)
    WHERE deleted_at IS NULL;
CREATE INDEX transactions_account_id_idx ON transactions (account_id);
CREATE INDEX transactions_category_id_idx ON transactions (category_id) WHERE category_id IS NOT NULL;
CREATE INDEX transactions_import_batch_id_idx ON transactions (import_batch_id) WHERE import_batch_id IS NOT NULL;
CREATE UNIQUE INDEX transactions_user_external_ref_uidx
    ON transactions (user_id, external_ref)
    WHERE external_ref IS NOT NULL;

-- Seed default system categories.
INSERT INTO categories (user_id, name, type, icon, color, is_system)
VALUES
    (NULL, 'Food & Dining', 'expense', 'utensils', '#3299FF', true),
    (NULL, 'Groceries', 'expense', 'shopping-bag', '#0068FF', true),
    (NULL, 'Rent & Housing', 'expense', 'home', '#6DB6FE', true),
    (NULL, 'Transport', 'expense', 'car', '#00D09E', true),
    (NULL, 'Utilities & Bills', 'expense', 'zap', '#F59E0B', true),
    (NULL, 'Shopping', 'expense', 'shopping-cart', '#EC4899', true),
    (NULL, 'Health', 'expense', 'heart-pulse', '#EF4444', true),
    (NULL, 'Entertainment', 'expense', 'film', '#8B5CF6', true),
    (NULL, 'Education', 'expense', 'graduation-cap', '#14B8A6', true),
    (NULL, 'Other Expense', 'expense', 'circle-ellipsis', '#64748B', true),
    (NULL, 'Salary', 'income', 'banknote', '#00D09E', true),
    (NULL, 'Freelance', 'income', 'laptop', '#10B981', true),
    (NULL, 'Bonus', 'income', 'gift', '#3B82F6', true),
    (NULL, 'Investment', 'income', 'trending-up', '#059669', true),
    (NULL, 'Other Income', 'income', 'wallet', '#64748B', true)
ON CONFLICT DO NOTHING;

-- Seed common MCC mappings pointing to default expense categories.
INSERT INTO mcc_mappings (mcc_code, default_category_id, description)
SELECT seed.mcc_code, c.id, seed.description
FROM (
    VALUES
        ('5812', 'Food & Dining', 'Eating Places and Restaurants'),
        ('5814', 'Food & Dining', 'Fast Food Restaurants'),
        ('5411', 'Groceries', 'Grocery Stores and Supermarkets'),
        ('4121', 'Transport', 'Taxicabs and Rideshare'),
        ('5541', 'Transport', 'Service Stations and Fuel'),
        ('4900', 'Utilities & Bills', 'Electric, Gas, Sanitary and Water Utilities'),
        ('5912', 'Health', 'Drug Stores and Pharmacies')
) AS seed(mcc_code, category_name, description)
JOIN categories c
  ON c.is_system = true
 AND c.type = 'expense'
 AND c.name = seed.category_name
ON CONFLICT (mcc_code) DO NOTHING;
