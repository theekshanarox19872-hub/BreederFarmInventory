Recommended steps (run from repo root):

1) Rotate the compromised keys immediately (Supabase, JWT, DB passwords).

2) Remove secrets from history:
   # Install git-filter-repo (preferred)
   pip install git-filter-repo

   # Example: remove a specific string from history
   # Create a replacements.txt file with lines like:
   # OLD_SECRET==>[REDACTED]

   git clone --mirror <repo-url> repo-mirror.git
   cd repo-mirror.git
   git filter-repo --replace-text ../replacements.txt

   # Or remove files containing secrets
   git filter-repo --path filename_with_secret --invert-paths

   # Alternative: BFG Repo-Cleaner
   # java -jar bfg.jar --delete-files id_rsa --no-blob-protection
   # git reflog expire --expire=now --all && git gc --prune=now --aggressive

3) Force-push cleaned repo:
   git push --force origin main

4) Revoke old keys and reissue new ones, update deployed env vars.
