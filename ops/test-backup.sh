#!/usr/bin/env bash
# Teste offline do fluxo de arquivos; não testa criptografia real.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir "$tmp/bin"
cat > "$tmp/bin/pg_dump" <<'MOCK'
#!/bin/bash
[[ $PGSERVICE = ficticio ]] || exit 99
printf 'DADOS FICTICIOS'
[[ ${FALHA:-} != dump ]]
MOCK
cat > "$tmp/bin/age" <<'MOCK'
#!/bin/bash
[[ $1 = -R && $3 = -o ]] || exit 99
{ printf 'MOCK:'; cat; } > "$4"
[[ ${FALHA:-} != age ]]
MOCK
chmod +x "$tmp/bin/"*
export PATH="$tmp/bin:$PATH" PGSERVICE=ficticio
touch "$tmp/recipients"
if bash ops/backup.sh "$tmp/recipients" "$tmp/f.dump.age"; then exit 1; fi
export BACKUP_AUTORIZADO=SIM
bash ops/backup.sh "$tmp/recipients" "$tmp/f.dump.age"
[[ $(cat "$tmp/f.dump.age") = 'MOCK:DADOS FICTICIOS' ]]
[[ $(stat -c '%a' "$tmp/f.dump.age") = 600 ]]
if bash ops/backup.sh "$tmp/recipients" "$tmp/f.dump.age"; then exit 1; fi
for falha in dump age; do
  if FALHA=$falha bash ops/backup.sh "$tmp/recipients" "$tmp/$falha.dump.age"; then exit 1; fi
  [[ ! -e "$tmp/$falha.dump.age" ]]
done
[[ -z $(find "$tmp" -name '*.tmp.*' -print) ]]
echo 'Backup offline: 5 cenários OK (sem criptografia real).'
