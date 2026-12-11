<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Keep billing quantities in each item's pricing unit; use shared unit conversion and rounded line totals for voice input and manual billing so gram/kilogram and volume calculations agree.
- Use browser MediaRecorder with explicit start/stop and WebM/Ogg audio, server-only Sarvam codemix transcription, and Gateway menu-grounded interpretation; require review before billing so multilingual uncertainty never silently changes a bill.
- Apply conversational amendments through validated ordered operations against an active-order snapshot; invalidate reviews when the bill changes to prevent stale updates and preserve order numbers on amendments.
- Track order-session identity separately from its lines; only explicit New ends a session, so empty-order corrections retain their number and paid bills require explicit reopening before amendments.
- Load vendor payment settings from browser storage after hydration and persist only on explicit Save; generate payment URIs through the shared helper and never render a QR without a saved recipient.
- Treat a confirmed review or item-key tap as the complete resulting bill and replace the order lines with it; never re-merge those lines into the current bill, which would double-count quantities.
- Render payment confirmation as a replacement for the bill contents, with a single animation-ended overlay; this preserves session controls and avoids recurring flashes or delayed timers.
- Derive the blocking processing indicator from transcription and interpretation states so it clears on success, failure or component unmount without a separate timer.
- Docker builds use NITRO_PRESET=node-server and run `node .output/server/index.mjs` on HOST=0.0.0.0 PORT=3000; the default Cloudflare worker build cannot start under `vite preview` in a container.
- Keep report voice selection and playback lifecycle in the browser-safe report-speech helper; bound voice-loading waits and warn when no eligible voice exists instead of silently falling back, preventing stale or unintended announcements.
- Restore the last paid order number from the local sales ledger after hydration so new payments after refresh do not replace earlier daily sales.
- Derive remaining inventory from starting stock minus closed-order lines and the current confirmed bill; replacing current lines prevents duplicate deductions on amendments or payment, and shared unit conversion preserves weight/volume accounting.
