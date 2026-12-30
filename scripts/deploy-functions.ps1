[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)][ValidatePattern('^[a-z0-9]+$')][string]$FolderId,
    [Parameter(Mandatory)][ValidatePattern('^[a-z0-9]+$')][string]$FunctionId,
    [Parameter(Mandatory)][ValidatePattern('^[a-z0-9]+$')][string]$ServiceAccountId,
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$')][string]$Version,
    [Parameter(Mandatory)][ValidatePattern('^grpcs://[^\s,/?#=]+:\d+$')][string]$YdbEndpoint,
    [Parameter(Mandatory)][ValidatePattern('^/[^\s,?#=]+$')][string]$YdbDatabase,
    [ValidateSet('ReplicaA', 'Router')][string]$Target = 'ReplicaA',
    [ValidatePattern('^https://[^\s,?#=]+$')][string]$ReplicaAUrl,
    [ValidatePattern('^https://[^\s,?#=]+$')][string]$ReplicaBUrl,
    [string]$PythonExe
)

$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/common.ps1"

$packageArgs = @('-m', 'backend.package_function')
$environment = @("YDB_ENDPOINT=$YdbEndpoint", "YDB_DATABASE=$YdbDatabase", 'YDB_AUTH_MODE=metadata')
if ($Target -eq 'Router') {
    if (!$ReplicaAUrl -or !$ReplicaBUrl) { throw 'Router requires -ReplicaAUrl and -ReplicaBUrl.' }
    $packageArgs += '--router'
    $archive = Join-Path $RepoRoot 'backend/dist/router.zip'
    $entrypoint = 'router_handler.handler'
    $environment += @('ROUTER_AUTH_MODE=iam', "REPLICA_A_URL=$ReplicaAUrl", "REPLICA_B_URL=$ReplicaBUrl")
} else {
    $archive = Join-Path $RepoRoot 'backend/dist/function.zip'
    $entrypoint = 'function_handler.handler'
    $environment += @("BACKEND_VERSION=$Version", 'REPLICA_ID=A')
}

if (!$PSCmdlet.ShouldProcess("function $FunctionId in folder $FolderId", "Package $Target and publish version $Version")) {
    return
}

if (!$PythonExe) { $PythonExe = Get-ProjectPython }
Push-Location -LiteralPath $RepoRoot
try {
    Invoke-CheckedCommand -Executable $PythonExe -ArgumentList $packageArgs
    Invoke-CheckedCommand -Executable 'yc' -ArgumentList @(
        'serverless', 'function', 'version', 'create',
        '--folder-id', $FolderId, '--function-id', $FunctionId, '--service-account-id', $ServiceAccountId,
        '--runtime', 'python312', '--entrypoint', $entrypoint, '--source-path', $archive,
        '--memory', '512MB', '--execution-timeout', '30s',
        '--metadata-options', 'gce-http-endpoint=enabled',
        '--description', "Meowments $Target $Version", '--environment', ($environment -join ',')
    )
} finally {
    Pop-Location
}
