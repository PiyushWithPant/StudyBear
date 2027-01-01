# StudyBear: Project Notes

My motto: **Read beyond the page. Think beyond the answer.**

Finish StudyBear with the fewest necessary AI tokens and credits without sacrificing quality. Build on the current app and follow Piyush's priorities one iteration at a time. Make focused changes, preserve working behavior, and use the smallest checks that verify the actual outcome. Skip unrelated exploration, redesigns, and repeated checks.

## Start here (current status, December 2026)

If I start a new chat, this section tells me where I am.

**Name and brand**

- The project was called ScholarGPT. I renamed it to **StudyBear** (I picked it over names like BusyBee) because it feels friendly, like a study buddy.
- Motto, used in the app subtitle, README, and here: **Read beyond the page. Think beyond the answer.**
- GitHub repo: `https://github.com/PiyushWithPant/StudyBear` (renamed from `ScholarGPT`, history kept). Local `origin` points there, branch `main`. The local folder is still named `ScholarGPT`, which does not matter.

**Goal**

- A free, always-on public link for my resume, with no Streamlit header and no sleeping server. Then I want to keep improving quality and add the future features below.

**Architecture I chose (all free tier)**

- **Cloudflare Pages** (project `studybear`) serves the website and is the public resume link: `https://studybear.pages.dev`, once created.
- **Cloudflare Worker** (`studybear`) is the hidden backend. It runs Workers AI, because Pages cannot hold the AI binding in my setup. Pages forwards `/api/*` to it through the `BACKEND` service binding in `wrangler.jsonc`, via `functions/api/[[path]].js`.
- The Google/Groq Streamlit version (`app.py`, `backend.py`) stays only as a backup.

**Done**

- [X] Rebuilt the app for Cloudflare Workers AI (browser PDF.js plus Worker API). 6 focused tests pass, and the build, Pages Functions build, and Worker dry-run pass.
- [X] Renamed everything to StudyBear and added the motto.
- [X] Pushed to `PiyushWithPant/StudyBear` on `main`.
- [X] Deployed the backend Worker `studybear` with `npm run worker:deploy`. It is live at `https://studybear.piyushpant15.workers.dev` with the AI, rate limiter, and assets bindings. This URL also serves the full app, but it is not my preferred resume link.

**Next steps (not done yet)**

1. Create the Pages project in the Cloudflare dashboard. **Do not** use "Create application, From Git repository": that menu creates a *Worker* (it shows a "Deploy command" field) and says `studybear` already exists. Instead, open `https://dash.cloudflare.com/<account-id>/workers-and-pages/create/pages`, or look for "Looking to deploy Pages? Get started", then choose Connect to Git and `PiyushWithPant/StudyBear`. Use these settings:
   - Project name: `studybear`. If it is taken, pick another and update `name` in `wrangler.jsonc`.
   - Production branch: `main`
   - Framework preset: None
   - Build command: `npm ci && npm run build`
   - Build output directory: `dist`
   - Environment variable if needed: `SKIP_DEPENDENCY_INSTALL=1`
2. Open the Pages URL, upload `data/pdf/rag_notes.pdf`, and ask a question to confirm real AI answers and that the rate limiter gets the visitor IP through the service binding.
3. If my account no longer offers Pages, fall back to the Worker URL or a custom domain on the Worker.
4. Update the README and this file with the real link and verified status.
5. Only after the new link works, decide whether to delete the old `scholargpt-demo` Worker. It is still live.
6. Then improve quality and start the future vision features.

**My work laptop setup (corporate network)**

- GitHub and Cloudflare are only reachable through the corporate proxy. Plain `git push` fails with "Could not resolve host". I push and deploy with small Node helper scripts that ask for my proxy login each time and never save it.
- Commits must show only me: author `Piyush Pant <piyushpant15@gmail.com>`, with no Copilot/AI co-author trailers or AI mentions in commit messages.
- Node is not installed system-wide. I use a portable `node.exe`, so `node` alone is not recognized in PowerShell.
- PowerShell blocks `.ps1` scripts, so I use Node scripts or one-line commands.
- Wrangler is already logged in to my Cloudflare account. Local `wrangler dev` cannot reach Workers AI from this network, so I test real AI on the deployed site.

## StudyBear and Cloudflare migration

I am renaming the project to StudyBear and preparing its interface for Cloudflare Pages with GitHub-connected deployments. Pages is configured to forward API requests through a service binding to a `studybear` Worker. The Worker uses Workers AI's `@cf/meta/llama-3.3-70b-instruct-fp8-fast` for answers and `@cf/baai/bge-base-en-v1.5` for embeddings. The previous Streamlit implementation and its Google/Groq model configuration remain in `app.py` and `backend.py` as a backup. The old `scholargpt-demo` Worker remains deployed until the renamed setup is deployed and verified.

The new interface uses PDF.js to extract text in the browser, sends text chunks to Workers AI for embeddings, and keeps the resulting vectors in browser memory. Questions are embedded and matched against those vectors; the three closest chunks and the question are sent to the answer model. The PDF itself is not uploaded to the Worker. Text and questions are sent to Cloudflare and should not be treated as private or suitable for sensitive data.

The new interface limits PDFs to 10 MB and questions to 10 per document session, with 250 characters per question. The question counter is a browser-side usability limit, not a security or global usage limit. A separate approximate per-IP Worker rate limit helps reduce abuse, but can be bypassed and is not a strict global cap. The Workers AI free allowance is shared across visitors; exceeding it can make AI requests fail. The Worker-hosted app has been tested with a sample PDF and real AI; the new Pages integration still needs live verification.

See `cloudflare/`, `functions/`, `package.json`, `wrangler.jsonc` (Pages), and `wrangler.worker.jsonc` (backend Worker) for the new version. The sections below document the original Streamlit version.

## What I am building

StudyBear is my AI research assistant and study buddy. It lets a user upload one PDF and ask questions about its contents. I use retrieval-augmented generation (RAG) to find relevant parts of the document and provide them to a language model before it answers.

My goal is to make the application reliable enough to share publicly and feature on my resume. I want to keep hosting and API usage within free tiers where possible, while being honest about their limits and any costs that could arise.

## Future vision

I want StudyBear to become a personal research and learning companion, beyond chatting with one paper:

- Let researchers write their own notes and it would like a docs by google but simpler, better and more friendly UI.
- When user gives a paper, ai will give a structured summary (intro, motivation, gap, main finding, pros, cons, conclusion and limitation in short and simple words ELI5)
- Help users organize and remember insights across many papers, including when they read several papers a day. so basically, storing things for each paper so user can revisit previous study.
- Potentially help users discover similar papers or explore topics.
- Add a study environment for the user, no disturbance etc, just the paper and ai, that does not answer anything else and makes the user stick to study
- Timer or alarm, user can set timer or alarm and then application will remind the user to go and stretch.
- Open to more ideas, that makes our application more than RAG.
- All the data would be saved on the user storage, so user needs to connect to a local database only one time in the start of the application, and then that path would be remember by the oapplication, user can update the path later. user notes etc would be saved here. This is one time only, not everytime user opens the application.
- TODOs
- Photo
- About me
- Interactive book session (deep learning, rag notes, about me, etc things)
- perhaps 2 windows to the sides, and the computer in the mid with the book shelf above it.

These are future goals, not features currently available. Persistent storage, privacy, and free-tier limits will need consideration before implementation.

## How it works today

1. The Streamlit interface accepts one PDF and writes it to a temporary file in the application directory.
2. `PyPDFLoader` extracts its pages. LangChain's `RecursiveCharacterTextSplitter` splits the text into chunks of 1,000 characters with 200 characters of overlap.
3. Google `gemini-embedding-001` creates embeddings, which are indexed in a transient Chroma vector store. A retriever returns the top three matching chunks.
4. For each question, the app retrieves relevant chunks and sends their text and the question to Groq's `llama-3.3-70b-versatile` through a LangChain prompt and chain.
5. The prompt instructs the model to answer only from the retrieved context, say when the answer is unavailable, and keep the answer under 200 words. These are instructions, not guarantees of accuracy.

## Technology and services

| Component              | Current choice                                       |
| ---------------------- | ---------------------------------------------------- |
| Language and interface | Python, Streamlit, custom CSS                        |
| PDF processing         | LangChain `PyPDFLoader` and `pypdf`              |
| RAG orchestration      | LangChain and LangChain Expression Language          |
| Embeddings             | Google Generative AI API, `gemini-embedding-001`   |
| Vector store           | ChromaDB, created without a persistence directory    |
| Answer generation      | Groq API, `llama-3.3-70b-versatile`, temperature 0 |
| Configuration          | `python-dotenv` and environment variables          |

The APIs are external services: document chunks are sent to Google for embeddings, and retrieved text plus the user's question are sent to Groq for generation. Free-tier availability, quotas, model access, and pricing can change, so I need to check the providers' current terms and usage limits before publishing. The application does not enforce a global spending cap.

## Project files

- `app.py`: Streamlit interface, PDF upload, temporary-file handling, session state, and question form.
- `backend.py`: PDF loading, chunking, embeddings, vector retrieval, prompt, and model call.
- `requirements.txt`: pinned Python dependencies, including transitive packages.
- `data/pdf/rag_notes.pdf`: sample PDF included in the repository.
- `README.md`: existing project overview and setup instructions.
- `.gitignore`: excludes `.env`, `env/`, `__pycache__/`, and `.streamlit/`.
- `LICENSE`: MIT license.

## Running locally

Create a Python virtual environment, install `requirements.txt`, and set the API keys locally. The backend loads `.env` using `python-dotenv`; it needs `GOOGLE_API_KEY` for Google embeddings and `GROQ_API_KEY` for Groq. Never commit or share the keys.

```powershell
python -m venv env
.\env\Scripts\python.exe -m pip install -r requirements.txt
.\env\Scripts\python.exe -m streamlit run app.py
```

Create `.env` in the project root with these entries, replacing the placeholders locally:

```text
GOOGLE_API_KEY=your_google_api_key
GROQ_API_KEY=your_groq_api_key
```

The current dependency list is fully pinned and has not been verified on every operating system. In particular, check package compatibility if installation fails on Windows.

## Current limits and important caveats

- The interface accepts one PDF at a time. It allows up to 10 accepted questions per document session, with a maximum of 250 characters per question. A question is counted before the model call, including if that call fails. These are session-level controls, not provider-wide rate limits.
- Uploaded files are written temporarily to the application directory and normally removed in a `finally` block after indexing. This is not a guarantee of deletion after a crash, and the filename is based on the upload name. Review temporary-file safety and concurrent uploads before public use.
- Session state holds the retriever and chat history. Upload changes are detected by filename, so replacing a file with another of the same name may not trigger re-indexing. If indexing a new file fails, an earlier retriever can remain in the session.
- The app displays answers without source citations. Retrieval and model output can be incomplete or incorrect, even with temperature set to zero.
- The interface renders questions and model answers with HTML enabled, and error messages can expose exception details. Review input rendering and error handling before publishing.
- The README distinguishes the Cloudflare migration from the original application and includes both original API keys in its setup.
- The original Streamlit application has no automated tests. The Cloudflare Worker and Pages forwarding function have focused tests.

## Deployment direction

My priority is a public resume link using Cloudflare's free tier. The code is on GitHub (`PiyushWithPant/StudyBear`) and the backend Worker `studybear` is deployed. The Pages project is not created yet; see "Start here" for the exact steps. The Worker remains publicly accessible until its route is explicitly disabled. Verify the Pages service binding, provider quotas, privacy, security, and running costs before relying on the new link. The repository also lists a Streamlit Community Cloud URL, but its current availability has not been verified here.

## Working on this project

Keep changes focused, preserve existing behavior unless I approve a change, and explain important trade-offs simply. Test changes where practical, avoid committing secrets or uploaded documents, and keep this file and the README aligned with the actual implementation.
