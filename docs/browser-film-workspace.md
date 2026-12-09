# Browser Film Engine workspaces

The same project picker opens a Film Engine workspace for each locally created production. Local projects use the browser's IndexedDB for original media, edits, and history; the project ID scopes every read and write. The site continues to open without a new login. No project names or files are sent to a server from these Film Engine workspaces.

Existing supported server workspaces continue to use their current API. A built-in workspace only switches to device-local storage if the existing server explicitly reports that the project is not authorized; temporary server errors are surfaced rather than silently creating a separate workspace.

Sources accept supported images, sound, scripts, MP4 and MOV up to 24 MB per file. Projects and source data stay in the same browser profile; download originals before clearing site data or switching profiles. The local workspace does not queue or charge for generation, does not pretend to render, and does not change remote provider permissions. Delivery remains a manifest, not an encoded master.
