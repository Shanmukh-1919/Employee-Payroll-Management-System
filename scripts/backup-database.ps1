param(
    [string]$DatabaseName = "payroll_management_system",
    [string]$DatabaseUser = "root"
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
$backupDirectory = Join-Path $projectRoot "backups"
$dumpCommand = Get-Command mysqldump -ErrorAction SilentlyContinue

if ($DatabaseName -notmatch '^[A-Za-z0-9_]+$') {
    Write-Error "DatabaseName may contain only letters, numbers, and underscores."
    exit 1
}

if (-not $dumpCommand) {
    Write-Error "mysqldump was not found. Install MySQL Server tools or add the MySQL bin folder to PATH."
    exit 1
}

New-Item -ItemType Directory -Path $backupDirectory -Force | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupFile = Join-Path $backupDirectory "$DatabaseName-$timestamp.sql"

Write-Host "Creating backup for database '$DatabaseName'."
Write-Host "MySQL will ask for the database password; it is not saved in this script."
& $dumpCommand.Source --host=127.0.0.1 --port=3306 "--user=$DatabaseUser" --password --single-transaction --routines --triggers "--result-file=$backupFile" $DatabaseName

if ($LASTEXITCODE -ne 0) {
    Remove-Item -LiteralPath $backupFile -Force -ErrorAction SilentlyContinue
    throw "Database backup failed (mysqldump exit code $LASTEXITCODE)."
}

Write-Host "Backup saved to: $backupFile"
