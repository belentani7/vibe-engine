#requires -Version 5.1
<#
.SYNOPSIS
    Shallow-clones a GitHub account's repositories, audits them and reports
    cross-repository duplication. Read-only: it never deletes or rewrites repos.

.DESCRIPTION
    Uses the authenticated GitHub CLI for listing and the existing git
    credential setup for cloning. Private repositories require an authenticated
    `gh`. Large repositories are skipped by default to protect disk space.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File tools/clone-audit-dedupe.ps1
#>
[CmdletBinding()]
param(
    [string]$Owner = "belentani7",
    [int]$MaxRepos = 200,
    [int]$MaxRepoMb = 120,
    [string]$AuditRoot = "",
    [string]$AskPass = "",
    [switch]$SkipClone
)

$ErrorActionPreference = "Continue"

if (-not $AuditRoot) {
    $AuditRoot = Join-Path (Split-Path -Parent $PSScriptRoot) "audit"
}
if (-not $AskPass) {
    $AskPass = Join-Path $env:TEMP "kilo\askpass.cmd"
}

$AuditRoot = [IO.Path]::GetFullPath($AuditRoot)
$RepoRoot = Join-Path $AuditRoot "repos"
New-Item -ItemType Directory -Force -Path $RepoRoot | Out-Null

Write-Host "Listing repositories for $Owner ..."
$repos = gh repo list $Owner --limit $MaxRepos --json name,visibility,diskUsage,primaryLanguage,description,updatedAt,defaultBranchRef | ConvertFrom-Json
if (-not $repos) { throw "No repositories returned by gh." }

$ghToken = (gh auth token).Trim()
$env:GH_TOKEN = $ghToken
if (Test-Path -LiteralPath $AskPass) { $env:GIT_ASKPASS = $AskPass }
$env:GIT_TERMINAL_PROMPT = "0"

$textExt = @(
    ".md", ".txt", ".json", ".yml", ".yaml", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs",
    ".java", ".kt", ".py", ".rs", ".go", ".rb", ".php", ".cs", ".c", ".h", ".cpp", ".hpp",
    ".css", ".scss", ".html", ".htm", ".xml", ".toml", ".ini", ".cfg", ".sh", ".ps1", ".sql"
)
$scanExt = @(
    ".json", ".yml", ".yaml", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".py", ".java",
    ".properties", ".xml", ".toml", ".env", ".sh", ".ps1", ".md"
)
$boilerplate = @(
    "readme.md", "readme", "license", "license.md", ".gitignore", ".gitattributes",
    ".editorconfig", ".prettierrc", "package-lock.json", "yarn.lock", "pnpm-lock.yaml",
    ".npmrc", "tsconfig.json", ".nvmrc", ".python-version", "requirements.txt",
    ".env.example", "code_of_conduct.md", "contributing.md", "security.md",
    ".dockerignore", "makefile"
)
$skipDirPatterns = @(
    "\\\.git\\", "\\node_modules\\", "\\target\\", "\\dist\\", "\\build\\",
    "\\\.next\\", "\\vendor\\", "\\\.venv\\", "\\venv\\", "\\\.cache\\", "\\coverage\\"
)
$secretRules = @(
    @{ label = "openai_like"; regex = 'sk-[A-Za-z0-9]{20,}' },
    @{ label = "github_oauth"; regex = 'gho_[A-Za-z0-9]{20,}' },
    @{ label = "github_pat"; regex = 'ghp_[A-Za-z0-9]{20,}' },
    @{ label = "aws_access_key"; regex = 'AKIA[0-9A-Z]{16}' },
    @{ label = "google_api_key"; regex = 'AIza[0-9A-Za-z_\-]{30,}' },
    @{ label = "private_key_header"; regex = '-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----' }
)

$sha = [System.Security.Cryptography.SHA256]::Create()
function Get-FileSha([string]$Path) {
    $stream = [IO.File]::OpenRead($Path)
    try {
        $hash = $sha.ComputeHash($stream)
        return ([BitConverter]::ToString($hash)).Replace("-", "").ToLowerInvariant()
    } finally {
        $stream.Dispose()
    }
}

$globalHashes = @{}
$repoOrder = New-Object System.Collections.Generic.List[string]
$repoRecord = @{}
$secretFindings = New-Object System.Collections.Generic.List[object]

$index = 0
foreach ($repo in $repos) {
    $index++
    $name = $repo.name
    $sizeMb = [math]::Round(($repo.diskUsage / 1024.0), 2)
    $dest = Join-Path $RepoRoot $name
    $status = "cloned"
    $defaultBranch = $null
    if ($repo.defaultBranchRef) { $defaultBranch = $repo.defaultBranchRef.name }

    if ($repo.diskUsage -gt ($MaxRepoMb * 1024)) {
        $status = "skipped_large"
    } elseif ($SkipClone) {
        if (Test-Path -LiteralPath (Join-Path $dest ".git")) { $status = "existing" } else { $status = "missing" }
    } elseif (Test-Path -LiteralPath (Join-Path $dest ".git")) {
        $status = "existing"
    } else {
        Write-Host ("[{0}/{1}] clone {2} ({3} MB)" -f $index, $repos.Count, $name, $sizeMb)
        $publicUrl = "https://github.com/{0}/{1}.git" -f $Owner, $name
        $cloneUrl = "https://x-access-token:{0}@github.com/{1}/{2}.git" -f $ghToken, $Owner, $name
        & git -c credential.helper= clone --depth 1 --single-branch --quiet $cloneUrl $dest 2>&1 | Out-Null
        if ($LASTEXITCODE -ne 0) {
            $status = "clone_failed"
            Write-Warning ("clone failed: {0} (git exit {1})" -f $name, $LASTEXITCODE)
            if (Test-Path -LiteralPath (Join-Path $dest ".git\config")) {
                & git -C $dest remote set-url origin $publicUrl 2>$null
            }
        } else {
            & git -C $dest remote set-url origin $publicUrl 2>$null
        }
    }

    $record = [pscustomobject]@{
        name           = $name
        visibility     = $repo.visibility
        description    = $repo.description
        language       = $null
        diskUsageMb    = $sizeMb
        defaultBranch  = $defaultBranch
        updatedAt      = $repo.updatedAt
        status         = $status
        fileCount      = 0
        textFileCount  = 0
        totalBytes     = 0
        hasReadme      = $false
        hasLicense     = $false
        hasCi          = $false
        hasTests       = $false
        hasDockerfile  = $false
        hasPackageJson = $false
        hasPom         = $false
        secretHits     = 0
        duplicateFiles = 0
        duplicateRatio = 0.0
        lastCommit     = $null
        hashes         = $null
    }
    if ($repo.primaryLanguage) { $record.language = $repo.primaryLanguage.name }

    if ($status -eq "skipped_large" -or $status -eq "clone_failed" -or $status -eq "missing") {
        $repoRecord[$name] = $record
        $repoOrder.Add($name)
        continue
    }

    $files = Get-ChildItem -LiteralPath $dest -Recurse -File -Force -ErrorAction SilentlyContinue |
        Where-Object {
            $path = $_.FullName
            $skip = $false
            foreach ($pattern in $skipDirPatterns) {
                if ($path -match $pattern) { $skip = $true; break }
            }
            (-not $skip) -and ($_.Length -le 524288)
        }

    $hashes = New-Object "System.Collections.Generic.HashSet[string]"
    $totalBytes = 0
    $textFiles = 0
    $secretHits = 0

    foreach ($file in $files) {
        $totalBytes += $file.Length
        $ext = $file.Extension.ToLowerInvariant()
        $base = $file.Name.ToLowerInvariant()

        if ($scanExt -contains $ext -or $base -eq ".env") {
            if ($file.Length -le 102400) {
                try {
                    $content = Get-Content -LiteralPath $file.FullName -Raw -ErrorAction Stop
                    if ($content) {
                        $relPath = $file.FullName.Substring($dest.Length).TrimStart("\")
                        foreach ($rule in $secretRules) {
                            $hits = [regex]::Matches($content, $rule.regex)
                            if ($hits.Count -gt 0) {
                                $secretHits += $hits.Count
                                $secretFindings.Add([pscustomobject]@{
                                    repo = $name; file = $relPath; rule = $rule.label; count = $hits.Count
                                })
                            }
                        }
                    }
                } catch { }
            }
        }

        if ($textExt -contains $ext -and -not ($boilerplate -contains $base)) {
            $textFiles++
            $hash = Get-FileSha $file.FullName
            [void]$hashes.Add($hash)
            $rel = $file.FullName.Substring($dest.Length).TrimStart("\")
            if (-not $globalHashes.ContainsKey($hash)) {
                $globalHashes[$hash] = New-Object System.Collections.Generic.List[string]
            }
            $globalHashes[$hash].Add(("{0}::{1}" -f $name, $rel))
        }
    }

    $allFiles = Get-ChildItem -LiteralPath $dest -Recurse -File -Force -ErrorAction SilentlyContinue
    $relativePaths = @($allFiles | ForEach-Object { $_.FullName.Substring($dest.Length).TrimStart("\") })

    $record.fileCount = @($allFiles).Count
    $record.textFileCount = $textFiles
    $record.totalBytes = $totalBytes
    $record.hasReadme = [bool](@($relativePaths | Where-Object { $_ -match '(^|\\)README(\.[^\\]+)?$' }).Count)
    $record.hasLicense = [bool](@($relativePaths | Where-Object { $_ -match '(^|\\)LICENSE(\.[^\\]+)?$' }).Count)
    $record.hasCi = [bool](@($relativePaths | Where-Object { $_ -match '^\.github\\workflows\\' }).Count)
    $record.hasTests = [bool](@($relativePaths | Where-Object { $_ -match '(^|\\)(tests?|__tests__)\\' }).Count)
    $record.hasDockerfile = [bool](@($relativePaths | Where-Object { $_ -match '(^|\\)Dockerfile$' }).Count)
    $record.hasPackageJson = [bool](@($relativePaths | Where-Object { $_ -eq 'package.json' }).Count)
    $record.hasPom = [bool](@($relativePaths | Where-Object { $_ -eq 'pom.xml' }).Count)
    $record.secretHits = $secretHits
    $record.hashes = $hashes

    $lastCommit = & git -C $dest log -1 --format="%h %ci %s" 2>$null
    if ($LASTEXITCODE -eq 0 -and $lastCommit) { $record.lastCommit = ($lastCommit -join " ").Trim() }

    $repoRecord[$name] = $record
    $repoOrder.Add($name)
}

Write-Host "Computing cross-repository duplication ..."
foreach ($name in $repoOrder) {
    $record = $repoRecord[$name]
    if ($null -eq $record.hashes -or $record.hashes.Count -eq 0) { continue }

    $duplicateFiles = 0
    foreach ($hash in $record.hashes) {
        $owners = @()
        foreach ($entry in $globalHashes[$hash]) {
            $owners += ($entry -split "::", 2)[0]
        }
        $distinct = @($owners | Sort-Object -Unique)
        if ($distinct.Count -gt 1) { $duplicateFiles++ }
    }
    $record.duplicateFiles = $duplicateFiles
    $record.duplicateRatio = [math]::Round($duplicateFiles / [double]$record.hashes.Count, 3)
}

$pairShared = @{}
foreach ($entry in $globalHashes.GetEnumerator()) {
    $owners = @()
    foreach ($value in $entry.Value) {
        $owners += ($value -split "::", 2)[0]
    }
    $distinct = @($owners | Sort-Object -Unique)
    if ($distinct.Count -lt 2 -or $distinct.Count -gt 12) { continue }

    for ($i = 0; $i -lt $distinct.Count; $i++) {
        for ($j = $i + 1; $j -lt $distinct.Count; $j++) {
            $key = $distinct[$i] + "|" + $distinct[$j]
            if (-not $pairShared.ContainsKey($key)) { $pairShared[$key] = 0 }
            $pairShared[$key]++
        }
    }
}

$pairs = @()
foreach ($entry in $pairShared.GetEnumerator()) {
    $parts = $entry.Key -split "\|", 2
    $a = $parts[0]
    $b = $parts[1]
    $sa = 0
    $sb = 0
    if ($repoRecord[$a].hashes) { $sa = $repoRecord[$a].hashes.Count }
    if ($repoRecord[$b].hashes) { $sb = $repoRecord[$b].hashes.Count }
    if ($sa -eq 0 -or $sb -eq 0) { continue }

    $shared = $entry.Value
    $containment = [math]::Round($shared / [double][math]::Min($sa, $sb), 3)
    $jaccard = [math]::Round($shared / [double]($sa + $sb - $shared), 3)
    if ($shared -ge 3 -or ($containment -ge 0.5 -and $shared -ge 2)) {
        $pairs += [pscustomobject]@{
            a = $a; b = $b; shared = $shared
            containment = $containment; jaccard = $jaccard
        }
    }
}
$pairs = @($pairs |
    Sort-Object -Property @{ Expression = "shared"; Descending = $true },
                          @{ Expression = "containment"; Descending = $true } |
    Select-Object -First 40)

$topDuplicateFiles = @()
foreach ($entry in $globalHashes.GetEnumerator()) {
    $owners = @()
    foreach ($value in $entry.Value) { $owners += $value }
    $distinctRepos = @($owners | ForEach-Object { ($_ -split "::", 2)[0] } | Sort-Object -Unique)
    if ($distinctRepos.Count -ge 3) {
        $topDuplicateFiles += [pscustomobject]@{
            hash = $entry.Key.Substring(0, 12)
            repos = $distinctRepos.Count
            sample = @($owners | Select-Object -First 3)
        }
    }
}
$topDuplicateFiles = @($topDuplicateFiles | Sort-Object repos -Descending | Select-Object -First 30)

$crossRepoDup = 0
foreach ($hash in $globalHashes.Keys) {
    $owners = @()
    foreach ($value in $globalHashes[$hash]) { $owners += ($value -split "::", 2)[0] }
    if (@($owners | Sort-Object -Unique).Count -gt 1) { $crossRepoDup++ }
}

$cloned = @($repoOrder | Where-Object { $repoRecord[$_].status -in @("cloned", "existing") })
$skipped = @($repoOrder | Where-Object { $repoRecord[$_].status -eq "skipped_large" })
$failed = @($repoOrder | Where-Object { $repoRecord[$_].status -in @("clone_failed", "missing") })
$withSecrets = @($repoOrder | Where-Object { $repoRecord[$_].secretHits -gt 0 })

$emptyRepos = @($repoOrder | Where-Object {
    $r = $repoRecord[$_]
    ($r.status -in @("cloned", "existing")) -and ($r.textFileCount -eq 0)
})

$archiveCandidates = @($repoOrder | Where-Object {
    $r = $repoRecord[$_]
    ($r.status -in @("cloned", "existing")) -and ($r.textFileCount -ge 3) -and ($r.duplicateRatio -ge 0.8)
} | Sort-Object { $repoRecord[$_].duplicateRatio } -Descending)

$modeLabel = "clone + audit"
if ($SkipClone) { $modeLabel = "audit only" }

$skippedList = New-Object System.Collections.Generic.List[object]
foreach ($item in $skipped) {
    $skippedList.Add([pscustomobject]@{ name = [string]$item; mb = [double]$repoRecord[$item].diskUsageMb })
}

$failedList = New-Object System.Collections.Generic.List[object]
foreach ($item in $failed) {
    $failedList.Add([pscustomobject]@{ name = [string]$item; status = [string]$repoRecord[$item].status })
}

$secretRepoList = New-Object System.Collections.Generic.List[object]
foreach ($item in $withSecrets) {
    $secretRepoList.Add([pscustomobject]@{ name = [string]$item; hits = [int]$repoRecord[$item].secretHits })
}

$repoList = New-Object System.Collections.Generic.List[object]
foreach ($item in $repoOrder) {
    $r = $repoRecord[$item]
    $repoList.Add([pscustomobject]@{
        name = $r.name; visibility = $r.visibility; language = $r.language
        diskUsageMb = $r.diskUsageMb; status = $r.status
        fileCount = $r.fileCount; textFileCount = $r.textFileCount; totalBytes = $r.totalBytes
        hasReadme = $r.hasReadme; hasLicense = $r.hasLicense; hasCi = $r.hasCi
        hasTests = $r.hasTests; hasDockerfile = $r.hasDockerfile
        hasPackageJson = $r.hasPackageJson; hasPom = $r.hasPom
        secretHits = $r.secretHits; duplicateFiles = $r.duplicateFiles
        duplicateRatio = $r.duplicateRatio; lastCommit = $r.lastCommit
    })
}

$report = [ordered]@{
    generatedAt       = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    owner             = $Owner
    parameters        = [ordered]@{ maxRepos = $MaxRepos; maxRepoMb = $MaxRepoMb; skipClone = [bool]$SkipClone }
    summary           = [ordered]@{
        listed = $repos.Count
        cloned = $cloned.Count
        skippedLarge = $skipped.Count
        failed = $failed.Count
        reposWithSecretPatterns = $withSecrets.Count
        crossRepoDuplicateHashes = $crossRepoDup
        duplicatePairs = $pairs.Count
        archiveCandidates = $archiveCandidates.Count
        emptyOrNoText = $emptyRepos.Count
    }
    skippedLarge      = $skippedList.ToArray()
    failed            = $failedList.ToArray()
    reposWithSecrets  = $secretRepoList.ToArray()
    secretFindings    = $secretFindings.ToArray()
    archiveCandidates = $archiveCandidates
    emptyOrNoText     = @($emptyRepos)
    duplicatePairs    = $pairs
    topDuplicateFiles = $topDuplicateFiles
    repos             = $repoList.ToArray()
}
$report = [pscustomobject]$report

$report | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $AuditRoot "report.json") -Encoding UTF8

$lines = New-Object System.Collections.Generic.List[string]
$lines.Add("# Repository audit - $Owner")
$lines.Add("")
$lines.Add("Generated: $($report.generatedAt) - mode: $modeLabel")
$lines.Add("")
$lines.Add("## Summary")
$lines.Add("")
$lines.Add("- Repositories listed: **$($repos.Count)**")
$lines.Add("- Cloned/available: **$($cloned.Count)**")
$lines.Add("- Skipped by size (> $MaxRepoMb MB): **$($skipped.Count)**")
$lines.Add("- Clone failures: **$($failed.Count)**")
$lines.Add("- Repos with secret-like patterns: **$($withSecrets.Count)**")
$lines.Add("- Hashes duplicated across repos: **$crossRepoDup**")
$lines.Add("- Archive candidates: **$($archiveCandidates.Count)**")
$lines.Add("- Empty or binary-only: **$($emptyRepos.Count)**")
$lines.Add("")
$lines.Add("## Cloned repositories")
$lines.Add("")
$lines.Add("| Repo | Vis | MB | Language | README | CI | Tests | Docker | Secrets | Dup% |")
$lines.Add("| --- | --- | ---: | --- | --- | --- | --- | --- | ---: | ---: |")
foreach ($name in ($cloned | Sort-Object)) {
    $r = $repoRecord[$name]
    $readme = "no"; if ($r.hasReadme) { $readme = "yes" }
    $ci = "no"; if ($r.hasCi) { $ci = "yes" }
    $tests = "no"; if ($r.hasTests) { $tests = "yes" }
    $docker = "no"; if ($r.hasDockerfile) { $docker = "yes" }
    $pct = [math]::Round($r.duplicateRatio * 100, 1)
    $lines.Add("| $($r.name) | $($r.visibility) | $($r.diskUsageMb) | $($r.language) | $readme | $ci | $tests | $docker | $($r.secretHits) | $pct |")
}
$lines.Add("")
$lines.Add("## Secret-pattern findings")
$lines.Add("")
if ($secretFindings.Count -eq 0) {
    $lines.Add("No matches.")
} else {
    $lines.Add("Values are not stored; review each file and confirm whether the match is a real credential or a detection rule.")
    $lines.Add("")
    $lines.Add("| Repo | File | Rule | Matches |")
    $lines.Add("| --- | --- | --- | ---: |")
    foreach ($finding in $secretFindings) {
        $lines.Add("| $($finding.repo) | $($finding.file) | $($finding.rule) | $($finding.count) |")
    }
}
$lines.Add("")
$lines.Add("## Pairs with most shared content")
$lines.Add("")
if ($pairs.Count -eq 0) {
    $lines.Add("No relevant duplication across repositories.")
} else {
    $lines.Add("| A | B | Shared files | Containment | Jaccard |")
    $lines.Add("| --- | --- | ---: | ---: | ---: |")
    foreach ($pair in $pairs) {
        $lines.Add("| $($pair.a) | $($pair.b) | $($pair.shared) | $($pair.containment) | $($pair.jaccard) |")
    }
}
$lines.Add("")
$lines.Add("## Archive or merge candidates")
$lines.Add("")
if ($archiveCandidates.Count -eq 0) {
    $lines.Add("None under the current criteria (no text files or >=85% of files already present elsewhere).")
} else {
    foreach ($name in $archiveCandidates) {
        $r = $repoRecord[$name]
        $pct = [math]::Round($r.duplicateRatio * 100, 1)
        $lines.Add("- **$name** - $pct% duplicated files, $($r.textFileCount) text files.")
    }
}
$lines.Add("")
$lines.Add("## Empty or binary-only repositories")
$lines.Add("")
if ($emptyRepos.Count -eq 0) {
    $lines.Add("None.")
} else {
    $lines.Add("These have no text/code files after excluding git, dependencies and build output. They may be placeholders or asset-only repos; they are not automatically useless.")
    $lines.Add("")
    $shown = 0
    foreach ($name in $emptyRepos) {
        if ($shown -ge 40) { break }
        $lines.Add("- $name")
        $shown++
    }
    if ($emptyRepos.Count -gt 40) { $lines.Add("- ... and $($emptyRepos.Count - 40) more") }
}
$lines.Add("")
$lines.Add("## Skipped by size")
$lines.Add("")
if ($skipped.Count -eq 0) { $lines.Add("None.") } else {
    foreach ($name in $skipped) { $lines.Add("- $name ($($repoRecord[$name].diskUsageMb) MB)") }
}
$lines.Add("")
$lines.Add("## Notes")
$lines.Add("")
$lines.Add("- Cloned repositories live in ``audit/repos/`` and are git-ignored. This report deletes nothing.")
$lines.Add("- Duplication is content-based (SHA-256), excluding licences, lockfiles, configs and boilerplate.")
$lines.Add("- A high Dup% means much of the repo already exists elsewhere; it does not mean the repo is useless.")
$lines.Add("")

$lines -join "`n" | Set-Content -LiteralPath (Join-Path $AuditRoot "REPORT.md") -Encoding UTF8

Write-Host ""
Write-Host ("Done. {0} listed, {1} available, {2} skipped, {3} failed." -f $repos.Count, $cloned.Count, $skipped.Count, $failed.Count)
Write-Host ("Report: {0}" -f (Join-Path $AuditRoot "REPORT.md"))
