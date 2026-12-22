#!/usr/bin/env bash
# Executar apenas após autorização para a base selecionada no PGSERVICE.
set -euo pipefail
umask 077
[[ $# = 2 && -n ${PGSERVICE:-} && ${BACKUP_AUTORIZADO:-} = SIM ]] || { echo 'Uso: PGSERVICE=... BACKUP_AUTORIZADO=SIM bash ops/backup.sh destinatarios.age arquivo.dump.age' >&2; exit 2; }
dest=$2
[[ $dest = *.dump.age && ! -e $dest && -f $1 ]] || exit 2
command -v pg_dump >/dev/null
command -v age >/dev/null
tmp=$(mktemp -- "${dest}.tmp.XXXXXXXX")
trap 'rm -f -- "$tmp"' EXIT
pg_dump --format=custom --no-owner --no-privileges --no-password | age -R "$1" -o "$tmp"
# Publicação atômica sem sobrescrever o backup anterior.
ln -- "$tmp" "$dest"
