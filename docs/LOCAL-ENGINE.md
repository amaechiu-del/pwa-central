# Local Engine foundation

Reuse offline-storage.js, offline-sync.js, offline-backup.js and storage-health.js rather than duplicate them. Import openLocalEngine from src/local-engine.js for an explicitly named application and public data partition. The database name is deterministic and unambiguous. Close on version changes and when the application no longer needs the connection.

Namespaces are not access controls: scripts on the same origin can access IndexedDB. Never store credentials, personal records, payment data or private API responses through this foundation. The returned database is a low-level handle, not a content enforcement mechanism. Existing legacy databases are not migrated or deleted. Private record support requires separate threat modeling, encryption, key custody, account isolation, logout and recovery tests.

Next: real browser lifecycle and blocked-upgrade tests, bounded public record storage, OPFS capability detection, synchronization and recovery acceptance. Six-month retention is a target, never a guarantee.
