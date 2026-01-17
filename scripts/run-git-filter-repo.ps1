Param(
  [Parameter(Mandatory=$true)]
  [string]$RepoUrl,

  [string]$MirrorDir = "E:\repo-mirror.git",

  [string]$ReplacementsFile = "E:\BreederFarmInventory_InstallationPackage\replacements.txt",

  [string[]]$RemovePaths = @(
    'backend/.env',
    'backend/.env.example',
    'frontend/.env',
    'frontend/.env.example',
    'frontend/.env.local'
  ),

  [switch]$Execute
)

function Write-Section($s){ Write-Host "`n==== $s ====`n" -ForegroundColor Cyan }

Write-Section "Overview"
Write-Host "This helper will prepare commands to scrub secrets with git-filter-repo."
Write-Host "It will:"
Write-Host " - create a mirrored clone of $RepoUrl to $MirrorDir"
Write-Host " - remove specific paths from history"
Write-Host " - replace exact leaked strings using $ReplacementsFile"
Write-Host " - push the cleaned history (force)"

Write-Section "Important Warnings"
Write-Host "This rewrites git history. DO NOT run on a repo used by others without coordination."
Write-Host "Make a backup branch and inform collaborators. Rotate all exposed keys immediately after cleaning."

Write-Section "Prepared commands"

# 1) backup branch (run from your normal working clone)
$backupCmds = @(
  'cd E:\BreederFarmInventory_InstallationPackage',
  'git checkout -b backup-before-scrub',
  'git push origin backup-before-scrub'
)

Write-Host "# Backup commands (run in your working repo):"
$backupCmds | ForEach-Object { Write-Host "  $_" }

# 2) install git-filter-repo
Write-Host "`n# Install git-filter-repo (if not already installed):"
Write-Host "  pip install git-filter-repo"

# 3) mirror clone
$cloneCmd = "git clone --mirror $RepoUrl $MirrorDir"
Write-Host "`n# Mirror clone (creates a bare mirror to operate on):"
Write-Host "  $cloneCmd"

# 4) remove paths
$removePathsArgs = $RemovePaths | ForEach-Object { "--path '$_'" } | -join ' '
$filterRemoveCmd = "git filter-repo --invert-paths $removePathsArgs"
Write-Host "`n# Remove sensitive files from history (safer):"
Write-Host "  (run inside $MirrorDir)"
Write-Host "  $filterRemoveCmd"

# 5) replace-text
$replaceCmd = "git filter-repo --replace-text \"$ReplacementsFile\""
Write-Host "`n# Replace exact leaked strings using replacements.txt:"
Write-Host "  (run inside $MirrorDir)"
Write-Host "  $replaceCmd"

# 6) force push
$pushCmds = @(
  'git push --force --all',
  'git push --force --tags'
)
Write-Host "`n# Push cleaned history (force):"
$pushCmds | ForEach-Object { Write-Host "  $_" }

# 7) post-cleanup
Write-Host "`n# Post-cleanup for your working clone (run in your normal working copy):"
Write-Host "  git fetch origin --prune"
Write-Host "  git reflog expire --expire=now --all"
Write-Host "  git gc --prune=now --aggressive"

Write-Section "Execute"
if ($Execute) {
  Write-Host "You passed -Execute. The script will run the steps now."

  # Confirm
  $confirm = Read-Host "Type RUN to proceed"
  if ($confirm -ne 'RUN') { Write-Host "Cancelled by user."; exit 1 }

  # run backup commands in working copy
  Push-Location 'E:\BreederFarmInventory_InstallationPackage'
  try {
    git checkout -b backup-before-scrub
    git push origin backup-before-scrub
  } catch { Write-Host "Warning: backup branch creation failed or already exists." }
  Pop-Location

  # mirror clone
  if (Test-Path $MirrorDir) { Write-Host "Mirror dir exists; removing..."; Remove-Item $MirrorDir -Recurse -Force }
  git clone --mirror $RepoUrl $MirrorDir
  Push-Location $MirrorDir

  # remove paths
  $invPaths = $RemovePaths | ForEach-Object { "--path $_" }
  & git filter-repo --invert-paths $invPaths

  # replace text
  & git filter-repo --replace-text $ReplacementsFile

  # push cleaned history
  & git push --force --all
  & git push --force --tags

  Pop-Location
  Write-Host "Completed. Verify and rotate keys now." -ForegroundColor Green
} else {
  Write-Host "No -Execute switch provided; no commands were run. Inspect the above commands and run them manually or rerun with -Execute." -ForegroundColor Yellow
}
