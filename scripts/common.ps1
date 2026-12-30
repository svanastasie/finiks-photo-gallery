$RepoRoot = Split-Path -Parent $PSScriptRoot

function Invoke-CheckedCommand {
    param(
        [Parameter(Mandatory)][string]$Executable,
        [Parameter(Mandatory)][string[]]$ArgumentList
    )

    Write-Verbose "$Executable $($ArgumentList -join ' ')"
    & $Executable @ArgumentList
    $exitCode = $LASTEXITCODE
    if ($exitCode -ne 0) {
        throw "$Executable exited with code $exitCode."
    }
}

function Get-ProjectPython {
    $windowsPython = Join-Path $RepoRoot 'backend/.venv/Scripts/python.exe'
    if (Test-Path -LiteralPath $windowsPython -PathType Leaf) { return $windowsPython }
    $unixPython = Join-Path $RepoRoot 'backend/.venv/bin/python'
    if (Test-Path -LiteralPath $unixPython -PathType Leaf) { return $unixPython }
    return 'python'
}
