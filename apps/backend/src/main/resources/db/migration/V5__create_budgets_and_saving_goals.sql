-- Time-based spending budgets (e.g., Food 1,000,000 VND per week).
CREATE TABLE budgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    amount_limit NUMERIC(15, 2) NOT NULL,
    period_type TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    is_recurring BOOLEAN NOT NULL DEFAULT true,
    alert_threshold_pct SMALLINT NOT NULL DEFAULT 80,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT budgets_name_nonempty_chk CHECK (length(trim(name)) > 0),
    CONSTRAINT budgets_amount_limit_positive_chk CHECK (amount_limit > 0),
    CONSTRAINT budgets_period_type_chk CHECK (
        period_type IN ('daily', 'weekly', 'monthly', 'custom')
    ),
    CONSTRAINT budgets_date_bounds_chk CHECK (end_date IS NULL OR end_date >= start_date),
    CONSTRAINT budgets_custom_end_date_chk CHECK (period_type <> 'custom' OR end_date IS NOT NULL),
    CONSTRAINT budgets_alert_threshold_chk CHECK (alert_threshold_pct BETWEEN 1 AND 100),
    CONSTRAINT budgets_status_chk CHECK (status IN ('active', 'paused', 'archived'))
);

CREATE INDEX budgets_user_status_idx ON budgets (user_id, status);
CREATE INDEX budgets_category_id_idx ON budgets (category_id) WHERE category_id IS NOT NULL;

-- Personal saving goals (e.g., Emergency Fund, New Car, Travel).
CREATE TABLE saving_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    icon TEXT,
    color TEXT,
    target_amount NUMERIC(15, 2) NOT NULL,
    current_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    target_date DATE,
    status TEXT NOT NULL DEFAULT 'in_progress',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT saving_goals_name_nonempty_chk CHECK (length(trim(name)) > 0),
    CONSTRAINT saving_goals_target_positive_chk CHECK (target_amount > 0),
    CONSTRAINT saving_goals_current_nonnegative_chk CHECK (current_amount >= 0),
    CONSTRAINT saving_goals_status_chk CHECK (
        status IN ('in_progress', 'completed', 'cancelled')
    )
);

CREATE INDEX saving_goals_user_status_idx ON saving_goals (user_id, status);

-- Deposit / withdrawal contribution log for each saving goal.
CREATE TABLE saving_goal_contributions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    goal_id UUID NOT NULL REFERENCES saving_goals(id) ON DELETE CASCADE,
    transaction_id UUID REFERENCES transactions(id) ON DELETE SET NULL,
    type TEXT NOT NULL,
    amount NUMERIC(15, 2) NOT NULL,
    note TEXT,
    contributed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT saving_goal_contributions_type_chk CHECK (type IN ('deposit', 'withdraw')),
    CONSTRAINT saving_goal_contributions_amount_positive_chk CHECK (amount > 0)
);

CREATE INDEX saving_goal_contributions_goal_time_idx
    ON saving_goal_contributions (goal_id, contributed_at DESC);
CREATE INDEX saving_goal_contributions_transaction_id_idx
    ON saving_goal_contributions (transaction_id)
    WHERE transaction_id IS NOT NULL;
