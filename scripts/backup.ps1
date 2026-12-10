# Backup do banco do LINGUAS.
# Uso (na pasta do projeto, com o Docker Desktop aberto):
#     powershell -ExecutionPolicy Bypass -File scripts\backup.ps1
# Gera backups\linguas-AAAA-MM-DD_HHMM.dump e guarda só os 14 mais recentes.

$ErrorActionPreference = "Stop"
$Manter = 14

# Roda a partir da raiz do projeto, de onde quer que o script seja chamado (ex.: pelo Agendador).
Set-Location (Join-Path $PSScriptRoot "..")

$pasta = "backups"
New-Item -ItemType Directory -Force $pasta | Out-Null
$nome = "linguas-" + (Get-Date -Format "yyyy-MM-dd_HHmm") + ".dump"

# pg_dump roda DENTRO do container do banco e grava lá; depois copiamos o arquivo para o PC.
# -Fc = formato "custom" do Postgres: compactado, restaurado com pg_restore.
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -Fc -f /tmp/backup.dump linguas'
if ($LASTEXITCODE -ne 0) { throw "pg_dump falhou. O Docker Desktop e o banco estão ligados? (docker compose up -d)" }

docker compose cp db:/tmp/backup.dump (Join-Path $pasta $nome)
if ($LASTEXITCODE -ne 0) { throw "Não consegui copiar o backup para o PC." }
docker compose exec -T db rm -f /tmp/backup.dump

# Apaga os backups mais antigos, mantendo os $Manter mais recentes.
Get-ChildItem $pasta -Filter "linguas-*.dump" |
    Sort-Object Name -Descending |
    Select-Object -Skip $Manter |
    Remove-Item

$tamanho = [math]::Round((Get-Item (Join-Path $pasta $nome)).Length / 1KB, 1)
Write-Output "Backup criado: $pasta\$nome ($tamanho KB)"
