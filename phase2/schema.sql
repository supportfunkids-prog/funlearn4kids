PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS parents(id TEXT PRIMARY KEY, issuer TEXT NOT NULL, subject TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(issuer,subject));
CREATE TABLE IF NOT EXISTS learners(id TEXT PRIMARY KEY,parent_id TEXT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,label TEXT NOT NULL CHECK(length(label) BETWEEN 1 AND 40),created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS practice_events(id TEXT PRIMARY KEY,learner_id TEXT NOT NULL REFERENCES learners(id) ON DELETE CASCADE,module TEXT NOT NULL CHECK(module IN ('math','spelling','trace')),skill TEXT NOT NULL CHECK(length(skill)<=80),correct INTEGER CHECK(correct IN (0,1)),created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS learner_parent ON learners(parent_id);
CREATE INDEX IF NOT EXISTS practice_learner ON practice_events(learner_id,created_at);
