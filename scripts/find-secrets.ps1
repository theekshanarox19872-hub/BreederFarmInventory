Param(
  [string]$Path = "."
)

Write-Host "Searching for common secrets under $Path ..."
$patterns = @(
  'supabase', 'sb_publishable_', 'JWT_SECRET', 'SECRET', 'API_KEY', 'DB_PASSWORD',
  'DATABASE_URL', 'PASSWORD=', 'ACCESS_KEY', 'AIza[0-9A-Za-z_-]{35}', 'AKIA[0-9A-Z]{16}'
)

foreach ($p in $patterns) {
  Write-Host "`n-- Pattern: $p"
  Get-ChildItem -Path $Path -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -notmatch "\\node_modules\\" -and $_.FullName -notmatch "\\.git\\" } |
    ForEach-Object {
      Select-String -Path $_.FullName -Pattern $p -SimpleMatch -Quiet | Out-Null
      if ($?) {
        Select-String -Path $_.FullName -Pattern $p -SimpleMatch | ForEach-Object {
          Write-Host "$($_.Path):$($_.LineNumber): $($_.Line.Trim())"
        }
      }
    }
}
