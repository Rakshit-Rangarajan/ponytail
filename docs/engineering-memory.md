# Engineering memory (experimental)

Local-first, opt-in memory for engineering lessons. Requires Node.js 22 with node:sqlite support. The default is off. No external API, cloud database, or raw transcript collection.

Set PONYTAIL_MEMORY=1 in the environment from which the agent starts. Optionally set PONYTAIL_MEMORY_EMBED_MODEL to a locally installed Ollama embedding model (for example nomic-embed-text). Ollama must listen on 127.0.0.1:11434. Without it, the SQLite database uses deterministic hashed lexical vectors and word overlap, not semantic embeddings. With it, matching embeddings from the same model contribute to ranking. No cloud fallback. If Ollama is unavailable, retrieval and capture still work lexically.

The shared Claude Code/Codex prompt hook retrieves up to four lessons from the current Git checkout, capped to roughly 2,400 characters of memory context. It adds a conservative decision recommendation and asks the agent to capture verified reusable lessons when appropriate. Actual capture depends on agent tool access and compliance; it is not guaranteed. Other hosts can call the CLI directly; native integrations are not yet implemented.

Run from the target repository, replacing /path/to/ponytail with the plugin installation path:

    node /path/to/ponytail/hooks/ponytail-memory.js recall "SQLite database locked"
    node /path/to/ponytail/hooks/ponytail-memory.js decide "fix production migration"

For learn, pass a single JSON object on stdin:
    {"issue":"SQLite database locked","rootCause":"Concurrent writes","change":"Serialize writes","evidence":"Concurrency test passed","lesson":"Serialize conflicting writes","paths":["db.js"],"verified":true}

    node /path/to/ponytail/hooks/ponytail-memory.js learn < lesson.json

The verified flag is an attestation, not proof of successful execution. Store only evidence you actually checked. The stored commit is the HEAD at capture time, which may not yet contain uncommitted work. The engine deduplicates identical lessons; it does not yet automatically invalidate lessons when source code changes. Always inspect current code.

Memory is isolated by local checkout path, including worktrees. It does not automatically share across clones, repositories, or organizations. This is deliberate. SQLite is stored in the Ponytail configuration directory (memory.sqlite); override locally with PONYTAIL_MEMORY_DB. It is not encrypted; protect the directory and backups. Basic credential detection is not exhaustive; never submit secrets or client data. Do not include raw code, transcripts or credentials. Purge the current checkout's records using:

    node /path/to/ponytail/hooks/ponytail-memory.js purge --confirm

Logical deletion does not guarantee forensic erasure of SQLite pages, WAL files or backups.

The decision engine is a deterministic rules-based router (guardian, architect, debug, eco, standard), not a trained model. It recommends a workflow; it cannot authorize changes, choose a host model, or enforce budgets. Its keyword routing and ranking are experimental.

Next: trusted cross-checkout identities, commit-aware invalidation, automatic evidence capture, adapter conformance tests, optional vector indexing for larger stores, retrieval evaluation and actual token/correctness benchmarks.
