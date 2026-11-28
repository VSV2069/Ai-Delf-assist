#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Throwaway local PostgreSQL for migration & RLS testing without Docker.
#
#   scripts/db/local.sh start   # create (once) and start the cluster
#   scripts/db/local.sh reset   # recreate the database: shim + migrations + seed
#   scripts/db/local.sh test    # reset, then run pgTAP tests (supabase/tests)
#   scripts/db/local.sh psql    # open psql on the test database
#   scripts/db/local.sh stop    # stop the cluster
#
# With Docker available, prefer the official flow:
#   npx supabase start && npx supabase db reset && npx supabase test db
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
PG_DIR="${DELF_PG_DIR:-$ROOT/.local/postgres}"
PG_PORT="${DELF_PG_PORT:-54330}"
DB_NAME="${DELF_PG_DB:-delf_test}"
PG_BIN="${PG_BIN:-$(dirname "$(command -v pg_ctl 2>/dev/null || ls -d /usr/lib/postgresql/*/bin/pg_ctl | sort -V | tail -1)")}"

# initdb/postgres refuse to run as root; use the `postgres` system user then.
as_pg() {
  if [ "$(id -u)" = "0" ]; then
    runuser -u postgres -- "$@"
  else
    "$@"
  fi
}

psql_run() {
  as_pg "$PG_BIN/psql" -X -q -v ON_ERROR_STOP=1 -h "$PG_DIR" -p "$PG_PORT" "$@"
}

start() {
  mkdir -p "$PG_DIR"
  if [ "$(id -u)" = "0" ]; then chown -R postgres:postgres "$PG_DIR"; fi
  if [ ! -f "$PG_DIR/data/PG_VERSION" ]; then
    as_pg "$PG_BIN/initdb" -D "$PG_DIR/data" -U postgres --auth=trust --encoding=UTF8 --locale=C.UTF-8 >/dev/null
  fi
  if ! as_pg "$PG_BIN/pg_ctl" -D "$PG_DIR/data" status >/dev/null 2>&1; then
    as_pg "$PG_BIN/pg_ctl" -D "$PG_DIR/data" -l "$PG_DIR/postgres.log" -w \
      -o "-p $PG_PORT -k $PG_DIR -c listen_addresses=''" start >/dev/null
  fi
  echo "postgres running on socket $PG_DIR port $PG_PORT"
}

stop() {
  if [ -f "$PG_DIR/data/PG_VERSION" ]; then
    as_pg "$PG_BIN/pg_ctl" -D "$PG_DIR/data" -m fast stop >/dev/null 2>&1 || true
  fi
  echo "postgres stopped"
}

reset() {
  start
  psql_run -U postgres -d postgres -c "drop database if exists $DB_NAME with (force)" \
    -c "create database $DB_NAME"
  psql_run -U postgres -d "$DB_NAME" -f "$ROOT/scripts/db/supabase-shim.sql"
  for migration in "$ROOT"/supabase/migrations/*.sql; do
    echo "applying $(basename "$migration")"
    psql_run -U postgres -d "$DB_NAME" -f "$migration"
  done
  if [ -f "$ROOT/supabase/seed.sql" ]; then
    echo "seeding"
    psql_run -U postgres -d "$DB_NAME" -f "$ROOT/supabase/seed.sql"
  fi
  psql_run -U postgres -d "$DB_NAME" -c "create extension if not exists pgtap with schema extensions"
  echo "database $DB_NAME ready"
}

run_tests() {
  reset
  # pg_prove runs each file through psql; files manage their own transactions.
  as_pg pg_prove --ext .sql -h "$PG_DIR" -p "$PG_PORT" -U postgres -d "$DB_NAME" \
    "$ROOT"/supabase/tests/*.sql
}

case "${1:-}" in
  start) start ;;
  stop) stop ;;
  reset) reset ;;
  test) run_tests ;;
  psql) shift; psql_run -U postgres -d "$DB_NAME" "$@" ;;
  *) echo "usage: $0 {start|stop|reset|test|psql}" >&2; exit 64 ;;
esac
