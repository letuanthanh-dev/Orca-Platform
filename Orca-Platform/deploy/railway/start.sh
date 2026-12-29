#!/bin/sh
set -eu
umask 077
: "$POSTGRES_PASSWORD" "$ORCA_JWT_SECRET" "$ORCA_ADMIN_PASSWORD"
mkdir -p "$PGDATA" /data/uploads /run/orca-pg
chown postgres:postgres "$PGDATA" /run/orca-pg
chmod 700 "$PGDATA" /run/orca-pg
chown orca:orca /data/uploads
export PGHOST=/run/orca-pg POSTGRES_DB=orca_production PGUSER=postgres

stop_services() {
    trap - INT TERM EXIT
    if [ -n "$proxy" ]; then kill -TERM "$proxy" 2>/dev/null || true; fi
    if [ -n "$api" ]; then
        kill -TERM "$api" 2>/dev/null || true
        wait "$api" 2>/dev/null || true
    fi
    gosu postgres pg_ctl -D "$PGDATA" -m fast -w stop || true
}
proxy=""
api=""
trap 'exit 0' INT TERM
trap stop_services EXIT
if [ ! -s "$PGDATA/PG_VERSION" ]; then
    gosu postgres initdb -D "$PGDATA" -U postgres -E UTF8 --locale=C --auth-local=trust --auth-host=scram-sha-256
fi
gosu postgres pg_ctl -D "$PGDATA" -o "-c listen_addresses=127.0.0.1 -c unix_socket_directories=$PGHOST -c shared_buffers=16MB -c max_connections=16 -c work_mem=1MB -c maintenance_work_mem=12MB -c max_wal_size=80MB -c min_wal_size=32MB -c jit=off" -w start
gosu postgres psql -X -v ON_ERROR_STOP=1 -d postgres <<'SQL'
\getenv rolepassword POSTGRES_PASSWORD
SELECT format('CREATE ROLE orca_db_admin LOGIN PASSWORD %L', :'rolepassword')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname='orca_db_admin') \gexec
SELECT 'CREATE DATABASE orca_production OWNER orca_db_admin'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname='orca_production') \gexec
SQL
gosu postgres psql -X -v ON_ERROR_STOP=1 -d "$POSTGRES_DB" -c 'CREATE EXTENSION IF NOT EXISTS pgcrypto; CREATE EXTENSION IF NOT EXISTS pg_trgm; CREATE EXTENSION IF NOT EXISTS unaccent;'

export SERVER_PORT=8090 SERVER_ADDRESS=127.0.0.1
export SPRING_DATASOURCE_URL="jdbc:postgresql://127.0.0.1:5432/$POSTGRES_DB"
export SPRING_DATASOURCE_USERNAME=orca_db_admin SPRING_DATASOURCE_PASSWORD="$POSTGRES_PASSWORD"
export SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE=5 SPRING_DATASOURCE_HIKARI_MINIMUM_IDLE=1
export SERVER_TOMCAT_THREADS_MAX=14 SERVER_TOMCAT_THREADS_MIN_SPARE=2
export SPRING_SERVLET_MULTIPART_MAX_FILE_SIZE=8MB SPRING_SERVLET_MULTIPART_MAX_REQUEST_SIZE=9MB
export ORCA_UPLOAD_DIR=/data/uploads
export ORCA_API_URL=http://127.0.0.1:8090/api/v1
gosu orca /opt/java/openjdk/bin/java -Xms48m -Xmx152m -Xss512k -XX:ActiveProcessorCount=1 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -XX:MaxDirectMemorySize=24m -jar /srv/app.jar &
api=$!
for i in $(seq 1 180); do
    kill -0 "$api" || exit 1
    if wget -qO /dev/null "$ORCA_API_URL/posts"; then break; fi
    sleep 1
done
wget -qO /dev/null "$ORCA_API_URL/posts"
if [ ! -f /data/.orca-seeded ]; then
    gosu orca node /srv/Orca-Automation/05_SEED_LIVE_USERS_AND_DB_MEDIA.mjs
    touch /data/.orca-seeded
fi
gosu orca env -i PATH="$PATH" HOME=/tmp PORT="$PORT" XDG_CONFIG_HOME="$XDG_CONFIG_HOME" XDG_DATA_HOME="$XDG_DATA_HOME" caddy run --config /srv/deploy/Caddyfile --adapter caddyfile &
proxy=$!
while kill -0 "$api" && kill -0 "$proxy" && gosu postgres pg_ctl -D "$PGDATA" status >/dev/null; do
    sleep 3 &
    wait $!
done
exit 1
