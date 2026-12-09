# Project-scoped Studio sources
The Studio home can open many productions. A custom production's existing ID is registered when Film Engine opens. Registration is idempotent, so projects already created in the browser do not need to be recreated. This registers only Studio metadata; no render is triggered.

Sources supports common image, audio, document, MP4 and MOV formats. The existing 24 MB per-file limit remains. Original bytes are stored under the selected production and reads check the same production. The format checks screen common video container signatures; they are not a codec or playback validator.

New production scopes and video uploads require the owner Cloudflare Access session. Browser-supplied owner marker headers are not forwarded; the Studio frontend verifies the existing Access issuer/audience and sets its own marker when forwarding with its adapter credential. Direct adapter endpoints still require that credential. Legacy project reads keep their existing route behavior. The live rendering controls, dedicated provider route authorizations, and spend limits are unchanged.

Production preflight: verify that the owner Access session works on the Studio URL in use. Do not merge to main until this is confirmed; main automatically deploys production. After deployment, reopen a custom production without recreating it, use a small image and MP4 to verify the Source Library, and confirm that a second project does not show those assets. Do not submit any render to test uploads.
