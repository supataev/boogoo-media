# Supabase

- `migrations/`: every database change, in order, named `<version>_<name>.sql` to match the live project's migration history (`list_migrations`). Never edit an applied file; add a new one.
- `seed.sql`: sample polls for a fresh database (local tests and new environments only).
- `test/run.sh`: applies all migrations and the seed to a throwaway local Postgres 17, then runs the attack tests in `test/attacks.sql`. Needs `brew install postgresql@17`.
- Data changes made directly on live (Kyrgyz texts, the Mandelbrot address, positions) are data, not schema, and are not in migrations.
