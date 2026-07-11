# Shadow Learn

Python + React web app for regular YouTube videos. Paste a YouTube watch URL, play it in the page, and the backend returns normalized English-only timed captions that sync under the player. Frequently recurring content words are highlighted in the live caption line and listed in the side panel.

Regular YouTube and YouTube Kids watch URLs are supported. Kids links are normalized to the shared
video ID and played through the standard YouTube embed while keeping the same caption workflow.

Shadow Mirror adds a speaking-feedback loop in supported desktop browsers: learners hear one target
sentence, record and replay their own voice, compare it with the original, and explicitly submit the
take for a word-level match score and missed-word feedback. Speech recognition runs through the
browser's native Web Speech API; recordings stay in browser memory and are not uploaded or persisted.

Raw YouTube timing fragments are merged into shadowing sentences using punctuation, pauses, word
count, and maximum duration. This deterministic pass keeps the source wording intact instead of asking
an AI model to rewrite the transcript.

The learning workspace also includes a persistent local vocabulary system:

- Save words from the current sentence into custom lists such as daily life, CET-4, or CET-6.
- Review due words with an interval schedule that adapts to Again, Hard, and Good responses.
- Configure daily new-word volume, daily review volume, and overall plan duration.
- See a rule-based grammar breakdown for the current shadowing sentence.

Vocabulary progress is stored in browser local storage in this prototype.

Saved vocabulary is enriched through the backend with pronunciation, part of speech, Chinese meaning,
English definition, examples, and useful collocations. Lookups are cached and degrade to the saved
video context when third-party dictionary services are unavailable.

Successfully resolved YouTube links are also saved as lightweight personal resources. The Shadowing
home separates curated, transcript-tested recommendations from the learner's own recently parsed
videos. Resource records keep metadata only; captions are refreshed from the backend when a lesson is
opened so browser storage does not fill with full transcripts.

The product is separated into three focused views: the resource library, the Shadow lesson workspace,
and Vocabulary review. Opening or resolving any video enters the lesson workspace. Personal resources
remember the last sentence and completed sentence indexes so returning learners can continue where
they stopped.

Personal video resources can be organized into persistent custom folders. Removing a folder returns
its videos to the uncategorized view instead of deleting the video records or learning progress.

## Architecture

- `backend/app/api`: FastAPI HTTP routes.
- `backend/app/domain`: API/domain schemas.
- `backend/app/services`: YouTube URL parsing, transcript provider, and text processing.
- `backend/app/core`: app settings and configuration.
- `frontend/src/services`: browser API client.
- `frontend/src/hooks`: YouTube IFrame Player integration.
- `frontend/src/components`: UI components.
- `frontend/src/utils`: caption timing helpers.

The caption provider is isolated behind `YouTubeCaptionProvider`. YouTube's official Captions API requires OAuth for downloading caption tracks, so the current provider uses the public transcript surface through `youtube-transcript-api`. Replacing it with an OAuth-based official provider only touches `backend/app/services/caption_provider.py`.

## Run

From this project directory:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
```

Start both the backend API and React frontend:

```bash
npm run dev:all
```

Open:

```bash
http://localhost:5173
```

Use `localhost`, not `127.0.0.1`, so the browser keeps using the same local storage
space for saved vocabulary, video resources, folders, and progress.

The command starts:

- Backend API: `http://127.0.0.1:8000`
- React frontend: `http://localhost:5173`

Use `Ctrl+C` in that terminal to stop both services.

Or start the backend API manually:

```bash
source .venv/bin/activate
uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

Start the React frontend manually in another terminal:

```bash
npm install
npm run dev
```

Use the demo login:

```text
admin / 123456
```

This fixed credential and token are for local product validation only. Replace them with secure
password storage and expiring sessions before deployment.

The frontend proxies `/api` requests to `http://127.0.0.1:8000`, so keep both terminals running while using the app.

## Verify

```bash
pytest
npm run build
```

Run the live YouTube compatibility sample:

```bash
PYTHONPATH=backend .venv/bin/python backend/tests/run_youtube_success_rate.py
```

Validation and purchase-intent reports are stored in `reports/`.
