# IndexedDB lifecycle gate

Blocked upgrades reject with an actionable message; late upgrades are aborted and late successful connections closed. Version changes close existing connections. Missing required stores fail closed without deleting data. Read requests and transaction completion are observed together. No schema version increase or data migration. Tests use injected IndexedDB event doubles; actual multi-tab browser behavior and interruption recovery remain unverified. Previous foundation commit 6a8684c passed both CI workflows (46168872802, 46168872773).
