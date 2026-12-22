-- PHARMEdu Gen 3
-- Initial consultation session and transcript tables.

CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Authenticated learner or guest access.
    user_id TEXT,
    guest_token_hash TEXT,

    -- Scenario and assessment versions used by this session.
    scenario_id TEXT NOT NULL,
    scenario_version TEXT NOT NULL,
    rubric_version TEXT NOT NULL,

    status TEXT NOT NULL DEFAULT 'in_progress'
        CHECK (
            status IN (
                'in_progress',
                'submitted',
                'completed',
                'abandoned'
            )
        ),

    care_decision TEXT
        CHECK (
            care_decision IS NULL OR care_decision IN (
                'urgent_referral',
                'routine_gp_appointment',
                'recommend_otc_analgesia',
                'reassure_self_care'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    submitted_at TIMESTAMPTZ,

    CONSTRAINT sessions_owner_required
        CHECK (user_id IS NOT NULL OR guest_token_hash IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    session_id UUID NOT NULL
        REFERENCES sessions(id) ON DELETE CASCADE,

    sequence_number INTEGER NOT NULL
        CHECK (sequence_number > 0),

    sender TEXT NOT NULL
        CHECK (sender IN ('learner', 'patient')),

    content TEXT NOT NULL
        CHECK (length(trim(content)) > 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT messages_unique_sequence
        UNIQUE (session_id, sequence_number)
);

-- Efficient session lookup and ordered transcript retrieval.
CREATE INDEX IF NOT EXISTS idx_sessions_user_id
    ON sessions(user_id);

CREATE INDEX IF NOT EXISTS idx_sessions_guest_token_hash
    ON sessions(guest_token_hash);

CREATE INDEX IF NOT EXISTS idx_sessions_status
    ON sessions(status);

CREATE INDEX IF NOT EXISTS idx_messages_session_created
    ON messages(session_id, sequence_number);
