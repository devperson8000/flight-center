# Flight Center ZIP importer

This repository has a GitHub Actions workflow that replaces the default branch's project files with a ZIP attached to a published GitHub Release.

## Upload a new project version

1. Open the repository's **Releases** page and choose **Draft a new release**.
2. Create a new tag (for example, `upload-2026-12-25`) targeting the default branch.
3. Attach exactly one `.zip` file containing the replacement project.
4. Publish the release.

GitHub Actions validates and extracts the ZIP, removes the existing project files, copies in the new files, then commits the replacement to the default branch. The first ZIP works even when the repository contains no project files.

The ZIP may contain a single enclosing top-level folder; when it does, that folder is treated as the project root. Otherwise, the ZIP root is used. Archives must not contain Git metadata, unsafe paths, symbolic links, or more than 2 GiB of uncompressed content.

## What is preserved

The importer workflow at `.github/workflows/replace-from-release-zip.yml` is kept so later uploads continue to work. Git history and release tags are also retained. Other repository files, including any other workflows, are replaced by the ZIP.

## Vercel

Once the repository is linked to the Vercel project, each successful replacement commit can trigger a deployment from the default branch.
