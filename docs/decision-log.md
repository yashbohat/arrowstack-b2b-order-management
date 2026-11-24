# Architecture & Decision Log — Project 1

| Date | Decision | Rationale | Trade-off |
|---|---|---|---|
| 2026-11-24 | **Django REST Framework + React (Vite)** | Rapid relational modeling, built-in migrations, and clean RBAC within the 4-week sprint. | Documented alternative to Node/NestJS per handbook rules. |
| 2026-11-24 | **Atomic Transactions + `select_for_update()`** | Prevents overselling when concurrent buyers order limited stock. | Row-level DB lock during order checkout. |
| 2026-11-24 | **Immutable Audit Log Table** | Guarantees traceable records for all order, stock, and status changes. | Extra DB insert per state mutation. |
