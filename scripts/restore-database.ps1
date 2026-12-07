param(
    [Parameter(Mandatory = $true)]
    [string]$BackupFile,
    [string]$TargetDatabase = "payroll_restore_$(Get-Date -Format 'yyyyMMddHHmmss')",
    [string]$DatabaseUser = "root"
)

$ErrorActionPreference = "Stop"
$mysqlCommand = Get-Command mysql -ErrorAction SilentlyContinue
if (-not $mysqlCommand) {
    throw "mysql was not found. Install MySQL Server tools or add the MySQL bin folder to PATH."
}
if ($TargetDatabase -notmatch '^[A-Za-z0-9_]+$') {
    throw "TargetDatabase may contain only letters, numbers, and underscores."
}
$resolvedBackup = (Resolve-Path -LiteralPath $BackupFile -ErrorAction Stop).Path
if ([IO.Path]::GetExtension($resolvedBackup) -ne ".sql") {
    throw "Choose a .sql backup file."
}

Write-Host "This will import the selected backup into a new database named '$TargetDatabase'."
Write-Host "The script will not overwrite or delete an existing database. MySQL may ask for your password twice."
& $mysqlCommand.Source --host=127.0.0.1 --port=3306 "--user=$DatabaseUser" --password --execute="CREATE DATABASE $TargetDatabase"
if ($LASTEXITCODE -ne 0) {
    throw "Could not create the new restore database. No existing database was changed."
}

$mysqlPath = $resolvedBackup.Replace('\', '/')
$sourceCommand = "source `"$mysqlPath`""
& $mysqlCommand.Source --host=127.0.0.1 --port=3306 "--user=$DatabaseUser" --password "--database=$TargetDatabase" "--execute=$sourceCommand"
if ($LASTEXITCODE -ne 0) {
    throw "Restore failed. The original database was not modified; inspect '$TargetDatabase' before retrying."
}
Write-Host "Restore completed in database '$TargetDatabase'. The original database was left unchanged."
