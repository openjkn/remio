#!/bin/sh
set -eu

mkdir -p \
    /app/storage/app/public \
    /app/storage/app/private \
    /app/storage/framework/sessions \
    /app/storage/framework/cache \
    /app/storage/framework/views \
    /app/storage/logs

# Ensure the configured database exists on the shared PostgreSQL server.
if [ -n "${DATABASE_URL:-}" ]; then
    db_name="${DATABASE_URL##*/}"
    db_name="${db_name%%\?*}"
    admin_url="${DATABASE_URL%/*}/postgres"
    if ! psql "$admin_url" -tAc "SELECT 1 FROM pg_database WHERE datname = '$db_name'" | grep -q 1; then
        psql "$admin_url" -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"$db_name\""
    fi
fi

./app migrate --force
./app db:seed --force

exec ./app
