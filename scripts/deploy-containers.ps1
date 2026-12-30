[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)][ValidatePattern('^[a-z0-9]+$')][string]$FolderId,
    [Parameter(Mandatory)][ValidatePattern('^[a-z0-9]+$')][string]$ContainerId,
    [Parameter(Mandatory)][ValidatePattern('^[a-z0-9]+$')][string]$RegistryId,
    [Parameter(Mandatory)][ValidatePattern('^[a-z0-9]+$')][string]$ServiceAccountId,
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$')][string]$Version,
    [Parameter(Mandatory)][ValidatePattern('^grpcs://[^\s,/?#=]+:\d+$')][string]$YdbEndpoint,
    [Parameter(Mandatory)][ValidatePattern('^/[^\s,?#=]+$')][string]$YdbDatabase
)

$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/common.ps1"

$image = "cr.yandex/$RegistryId/meowments-api:${Version}"
if (!$PSCmdlet.ShouldProcess("container $ContainerId in folder $FolderId", "Build, push $image and deploy revision")) {
    return
}

$environment = @("YDB_ENDPOINT=$YdbEndpoint", "YDB_DATABASE=$YdbDatabase", 'YDB_AUTH_MODE=metadata',
    "BACKEND_VERSION=$Version", 'REPLICA_ID=B')
Invoke-CheckedCommand -Executable 'docker' -ArgumentList @(
    'build', '--platform', 'linux/amd64', '--file', (Join-Path $RepoRoot 'backend/Dockerfile'), '--tag', $image, $RepoRoot
)
Invoke-CheckedCommand -Executable 'docker' -ArgumentList @('push', $image)
Invoke-CheckedCommand -Executable 'yc' -ArgumentList @(
    'serverless', 'container', 'revision', 'deploy',
    '--folder-id', $FolderId, '--container-id', $ContainerId, '--service-account-id', $ServiceAccountId,
    '--runtime', 'http', '--image', $image, '--cores', '1', '--memory', '512MB',
    '--execution-timeout', '30s', '--min-instances', '0',
    '--metadata-options', 'gce-http-endpoint=enabled',
    '--description', "Meowments ReplicaB $Version", '--environment', ($environment -join ',')
)
