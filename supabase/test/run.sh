#!/bin/zsh
# Tests schema.sql + seed.sql on a throwaway local Postgres 17 (brew postgresql@17).
set -e
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
PG=$(brew --prefix postgresql@17)/bin
DIR=$(mktemp -d /tmp/bgpg.XXXX); PORT=54329
$PG/initdb -D $DIR/data -U postgres -A trust >/dev/null
$PG/pg_ctl -D $DIR/data -o "-p $PORT -k $DIR -c listen_addresses=''" -l $DIR/log start -w >/dev/null
trap "$PG/pg_ctl -D $DIR/data stop -m fast >/dev/null; rm -rf $DIR" EXIT
H=$(cd "$(dirname $0)" && pwd)
psql() { $PG/psql -h $DIR -p $PORT -U postgres -X -q -v ON_ERROR_STOP=1 "$@"; }
psql -f $H/stubs.sql -f $H/../schema.sql -f $H/../seed.sql
for f in $H/../patches/*.sql(N); do psql -f $f; done
psql -t -A -f $H/attacks.sql 2>&1 | grep -E 'PASS|FAIL' | sed 's/^psql:[^ ]* NOTICE:  //;s/^NOTICE:  //'
