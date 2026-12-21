-- In-app notifications for budget warnings, goal milestones, summaries, and AI insights.
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    reference_type TEXT,
    reference_id UUID,
    payload JSONB,
    is_read BOOLEAN NOT NULL DEFAULT false,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT notifications_type_chk CHECK (
        type IN ('budget_warning', 'budget_exceeded', 'goal_milestone', 'weekly_summary', 'ai_insight', 'system')
    ),
    CONSTRAINT notifications_title_nonempty_chk CHECK (length(trim(title)) > 0),
    CONSTRAINT notifications_body_nonempty_chk CHECK (length(trim(body)) > 0),
    CONSTRAINT notifications_reference_pair_chk CHECK (
        (reference_type IS NULL AND reference_id IS NULL) OR
        (reference_type IS NOT NULL AND reference_id IS NOT NULL)
    ),
    CONSTRAINT notifications_read_state_chk CHECK (
        (is_read = false AND read_at IS NULL) OR
        (is_read = true AND read_at IS NOT NULL)
    )
);

CREATE INDEX notifications_user_created_idx ON notifications (user_id, created_at DESC);
CREATE INDEX notifications_user_unread_idx
    ON notifications (user_id, created_at DESC)
    WHERE is_read = false;

-- AI financial assistant chat sessions.
CREATE TABLE ai_chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ai_chat_sessions_user_updated_idx
    ON ai_chat_sessions (user_id, updated_at DESC);

-- Ordered messages inside each AI chat session.
CREATE TABLE ai_chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES ai_chat_sessions(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    metadata JSONB,
    prompt_tokens INT,
    completion_tokens INT,
    model_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ai_chat_messages_role_chk CHECK (role IN ('user', 'assistant', 'system')),
    CONSTRAINT ai_chat_messages_content_nonempty_chk CHECK (length(trim(content)) > 0),
    CONSTRAINT ai_chat_messages_prompt_tokens_chk CHECK (prompt_tokens IS NULL OR prompt_tokens >= 0),
    CONSTRAINT ai_chat_messages_completion_tokens_chk CHECK (
        completion_tokens IS NULL OR completion_tokens >= 0
    )
);

CREATE INDEX ai_chat_messages_session_created_idx
    ON ai_chat_messages (session_id, created_at ASC);
