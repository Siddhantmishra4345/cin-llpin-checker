# AI Conversation Export

FileSure requires the **full, unedited AI conversations** used during development to be included in this folder.

## How to export your genuine Antigravity conversation

Antigravity's built-in desktop/IDE UI does **not** currently expose a universal one-click "Export as Markdown" button in all builds. To submit genuine, unedited history:

1. **Check your UI first:** If your Antigravity build shows a conversation menu/export option, export directly as Markdown (`.md`) and save the unmodified file here.
2. **Or copy the real local transcript log:** Antigravity saves each conversation's local log in your app data folder under:
   ```text
   ~/.gemini/antigravity/brain/<conversation-id>/.system_generated/logs/transcript.jsonl
   ```
   (A fuller record, `transcript_full.jsonl`, sits alongside it when fields are truncated.)
   You can copy the genuine unmodified `.jsonl` log — or use a local read-only converter such as the **Antigravity History** extension (Open VSX: `yunfenghello.antigravity-history`) if you are using the Antigravity IDE — to convert the exact raw session into Markdown without editing prompts or responses.
3. **Commit the unmodified file(s)** before pushing to GitHub:
   ```bash
   git add ai-chats/
   git commit -m "Add unedited AI development conversation export"
   ```

> **Important:** Do **not** summarize, rewrite, reconstruct, or fabricate prompts/responses. No AI conversation transcripts have been fabricated or placed in this folder automatically.
