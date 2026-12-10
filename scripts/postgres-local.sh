#!/bin/sh
set -eu

project_dir=$(cd "$(dirname "$0")/.." && pwd)
data_dir="$project_dir/work/postgres-local"
port=55438
dev_password=tennisspecs_local

if [ -z "${TENNISSPECS_PG_BIN:-}" ]; then
  if [ -x /opt/homebrew/opt/postgresql@15/bin/pg_ctl ]; then
    TENNISSPECS_PG_BIN=/opt/homebrew/opt/postgresql@15/bin
  elif [ -x /usr/local/opt/postgresql@15/bin/pg_ctl ]; then
    TENNISSPECS_PG_BIN=/usr/local/opt/postgresql@15/bin
  elif pg_ctl_path=$(command -v pg_ctl); then
    TENNISSPECS_PG_BIN=$(dirname "$pg_ctl_path")
  else
    echo 'Install PostgreSQL locally or start the Docker Compose service.' >&2
    exit 1
  fi
fi

pg() {
  program=$1
  shift
  "$TENNISSPECS_PG_BIN/$program" "$@"
}

case "${1:-start}" in
  start)
    if ! pg pg_ctl status -D "$data_dir" >/dev/null 2>&1; then
      if pg pg_isready -q -h 127.0.0.1 -p "$port"; then
        echo "Port $port already has a PostgreSQL server. Pick one local setup." >&2
        exit 1
      fi
      mkdir -p "$project_dir/work"
      if [ ! -s "$data_dir/PG_VERSION" ]; then
        printf '%s\n' "$dev_password" | pg initdb -D "$data_dir" -U tennisspecs \
          --auth=scram-sha-256 --pwfile=/dev/stdin --encoding=UTF8 --no-locale
      fi
      pg pg_ctl -w -D "$data_dir" -l "$data_dir/postgres.log" \
        -o "-h 127.0.0.1 -p $port -c unix_socket_directories=''" start
    fi
    if ! PGPASSWORD="$dev_password" pg psql -h 127.0.0.1 -p "$port" -U tennisspecs \
      -d postgres -Atqc "SELECT 1 FROM pg_database WHERE datname = 'tennisspecs'" | grep -qx 1; then
      PGPASSWORD="$dev_password" pg createdb -h 127.0.0.1 -p "$port" -U tennisspecs tennisspecs
    fi
    printf 'PostgreSQL lokal siap di 127.0.0.1:%s\n' "$port"
    ;;
  status) pg pg_ctl status -D "$data_dir" ;;
  stop) pg pg_ctl -w stop -m fast -D "$data_dir" ;;
  *) echo 'Usage: npm run db:local -- [start|status|stop]' >&2; exit 1 ;;
esac
