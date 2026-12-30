[CmdletBinding(SupportsShouldProcess, DefaultParameterSetName = 'Cloud')]
param(
    [Parameter(Mandatory, ParameterSetName = 'Cloud')][ValidatePattern('^[a-z0-9]+$')][string]$FolderId,
    [Parameter(Mandatory, ParameterSetName = 'Cloud')][ValidatePattern('^[a-z0-9]+$')][string]$DatabaseId,
    [Parameter(Mandatory, ParameterSetName = 'Local')][switch]$Local,
    [Parameter(ParameterSetName = 'Local')][ValidatePattern('^grpc://(localhost|127\.0\.0\.1):\d+$')]
    [string]$LocalEndpoint = 'grpc://127.0.0.1:2136',
    [Parameter(ParameterSetName = 'Local')][string]$LocalDatabase = '/local',
    [string]$ManifestPath,
    [string]$PythonExe
)

$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/common.ps1"

$target = if ($Local) { "$LocalEndpoint $LocalDatabase" } else { "database $DatabaseId in folder $FolderId" }
if (!$PSCmdlet.ShouldProcess($target, 'Create missing tables and register photos')) { return }

if (!$PythonExe) { $PythonExe = Get-ProjectPython }
$pythonArgs = @('-m', 'backend.init_db')
if ($ManifestPath) {
    $pythonArgs += @('--manifest', (Resolve-Path -LiteralPath $ManifestPath).ProviderPath)
}

$settings = @('YDB_ENDPOINT', 'YDB_DATABASE', 'YDB_AUTH_MODE', 'YDB_IAM_TOKEN')
$previous = @{}
foreach ($key in $settings) { $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process') }

Push-Location -LiteralPath $RepoRoot
try {
    if ($Local) {
        $env:YDB_ENDPOINT = $LocalEndpoint
        $env:YDB_DATABASE = $LocalDatabase
        $env:YDB_AUTH_MODE = 'anonymous'
        [Environment]::SetEnvironmentVariable('YDB_IAM_TOKEN', $null, 'Process')
    } else {
        $metadata = (Invoke-CheckedCommand -Executable 'yc' -ArgumentList @(
            'ydb', 'database', 'get', '--id', $DatabaseId, '--folder-id', $FolderId, '--format', 'json'
        )) -join "`n" | ConvertFrom-Json
        if ($metadata.id -ne $DatabaseId -or $metadata.folder_id -ne $FolderId) {
            throw 'The returned YDB database does not match the requested database and folder.'
        }
        if ($metadata.endpoint -notmatch '^(grpcs://[^/?#\s]+?)/?\?database=([^&#\s]+)$') {
            throw 'Unexpected YDB endpoint returned by yc.'
        }
        $env:YDB_ENDPOINT = $Matches[1]
        $env:YDB_DATABASE = [Uri]::UnescapeDataString($Matches[2])
        if (!$env:YDB_DATABASE.StartsWith('/')) { throw 'Invalid YDB database path.' }
        $env:YDB_AUTH_MODE = 'token'
        $env:YDB_IAM_TOKEN = ((Invoke-CheckedCommand -Executable 'yc' -ArgumentList @('iam', 'create-token')) -join '').Trim()
        if (!$env:YDB_IAM_TOKEN) { throw 'yc did not return an IAM token.' }
    }
    Invoke-CheckedCommand -Executable $PythonExe -ArgumentList $pythonArgs
} finally {
    foreach ($key in $settings) { [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process') }
    Pop-Location
}
