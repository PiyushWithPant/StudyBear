# 📚 StudyBear

**Read beyond the page. Think beyond the answer.**

## Cloudflare Pages deployment (in progress)

The StudyBear interface uses PDF.js in the browser and is configured for Cloudflare Pages. Pages forwards API requests through a service binding to the `studybear` Worker, which uses Cloudflare Workers AI embeddings and Llama 3.3 70B for answers. It accepts a PDF up to 10 MB and 10 questions per document session. Extracted text and questions are sent to Cloudflare; do not upload sensitive documents. Free AI usage is shared and limited, and availability is not guaranteed.

With Node.js 22.19 or later:

```text
npm install
npm test
npm run build
npm run dev
```

The homepage is the **Cabin Desk**, an original illustrated first-person dashboard. Click the monitor or press **Enter** to open the PDF workspace. Move the mouse (or drag on touch screens, or use the arrow keys) to look around, click the window to take in the view, sip the coffee, and eat the sandwich. The lantern starts at max brightness on a fresh visit; click it to cycle through off, low, medium, and max. Your choice is remembered on this device. Mouse-driven movement is disabled when reduced motion is requested. The notebook and small to-do diary are placeholders; they do not save data yet.

Pages Git integration should use the repository root, `main` as its production branch, `npm run build` as its build command, and `dist` as its output directory. Set the build environment variable `SKIP_DEPENDENCY_INSTALL=1` and use `npm ci && npm run build` instead if automatic dependency detection also tries to install the original Python dependencies. `.nvmrc` selects the Node version. The Pages project name must match `wrangler.jsonc`; if `studybear` is unavailable, update it to the actual project name.

The backend Worker must exist in the same Cloudflare account under the service name in `wrangler.jsonc`. `npm run worker:deploy` deploys that Worker and should only be run intentionally. Workers AI calls require an eligible Cloudflare account and consume its allowance, including during local development. The browser-side question limit and approximate per-IP rate limit do not prevent all abuse. The `studybear` backend Worker is deployed. The Pages project has not yet been created or verified end to end.

The original Google/Groq Streamlit implementation remains below and in `app.py` and `backend.py`. Its setup requires both `GOOGLE_API_KEY` and `GROQ_API_KEY`.

The original StudyBear Streamlit application is a Retrieval-Augmented Generation (RAG) workspace for asking questions about a PDF. It uses LangChain, Streamlit, and a transient ChromaDB vector store. It is a prototype: answers can be incorrect, API usage is subject to provider limits, and uploaded data is sent to external AI providers.

---

## 🛠️ Tech Stack & Architecture

- **Orchestration:** LangChain Expression Language (LCEL)
- **Vector Database:** ChromaDB (Transient, running entirely in-memory per user session)
- **Embeddings Model:** Google AI Studio `gemini-embedding-001`
- **Generative LLM:** Groq's `llama-3.3-70b-versatile` (Configured at `temperature=0` for anti-hallucination guardrails)

---

## 🚀 Key Features

* **Free-tier goal:** The application can use provider free tiers where available, subject to their quotas and terms.
* **Transient Index:** Documents are indexed without a Chroma persistence directory. The app writes a temporary PDF to disk during processing and sends text to Google and Groq.
* **Recursive Parsing:** Leverages a `RecursiveCharacterTextSplitter` configured for a 1,000-character chunk size and 200-character overlap to preserve semantic context across multi-column academic layouts.
* **Rate-Limit Safeguards:** Implements Streamlit form barriers to freeze execution during active typing, preventing rapid keystroke script refreshes from exhausting API quotas.

---

## 📂 Project Structure

```text
studybear/
│
├── .env                # Local API Keys (Excluded from version control)
├── .gitignore          # Git exclusion rules 
├── requirements.txt    # Frozen python package dependencies
├── backend.py          # Vector pipeline, LCEL chains, and ingestion logic
└── app.py              # Reactive UI layout and state management engine
```


---

## ⚙️ Local Installation & Setup

1. Clone the Workspace

```
git clone https://github.com/PiyushWithPant/StudyBear.git
```

Go to the root dir

```
cd StudyBear
```

2. Create virtual env

```
python -m venv env
```

2. Activate env 

- On MacOS
```
source env/bin/activate
```

- On Windows

```
env\Scripts\activate
```

3. Install all dependencies

```
pip install -r requirements.txt
```


4. Configure Environment Secrets

```
GOOGLE_API_KEY="YourSecretKey..."
GROQ_API_KEY="YourSecretKey..."
```

5. Launch the streamlit server

```
streamlit run app.py
```

---


## ⚖️ License
Distributed under the MIT License. See `LICENSE` for more information.


---

> By Piyush Pant (पियुष पंत)