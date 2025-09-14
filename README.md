# Qwen Chat Flask Service

Simple Flask REST API exposing a `/chat` endpoint that wraps the **Qwen/Qwen3-0.6B** (default) model using Hugging Face `transformers`.

## Key Points

- Model loading code placed inside `models/` (requirement).
- By default the model is re-initialized on every `/chat` request (`force_reload: true`), matching the requirement. Set `force_reload: false` in the JSON payload to reuse a cached model within the process.
- Supports optional "thinking" mode via either:
  - JSON field: `{ "think": true | false }`
  - Inline tags in the query: `/think` or `/no_think` (ignored if explicit flag provided).

## Install

Create / activate a virtual environment, then install dependencies:

```
pip install -r requirements.txt
```

## Run

```
python app.py
```

Server listens on `http://127.0.0.1:5000`.

## Example Request

```
POST /chat
Content-Type: application/json

{
  "query": "How many r's in strawberries?",
  "think": true,
  "max_new_tokens": 256,
  "force_reload": true
}
```

## Response Shape

```
{
  "response": "...assistant visible answer...",
  "thinking": "...internal chain of thought or None...",
  "history": [ {"role": "user", "content": "..."}, {"role": "assistant", "content": "..."} ],
  "meta": {
    "model": "Qwen/Qwen3-0.6B",
    "max_new_tokens": 256,
    "thinking_enabled": true,
    "prompt_tokens": 123,
    "completion_tokens": 45,
    "total_tokens": 168
  }
}
```

## Environment Variables

`MODEL_NAME` can override the default model.

## Notes

- Reloading the model each request is expensive; for performance set `force_reload` to `false` or export a Gunicorn worker that keeps the model in memory.
- This sample does not implement authentication or rate limiting.
