"""Static system prompt for the Qwen chatbot.

Edit the `SYSTEM_PROMPT` string below to change the assistant's behavior.
No environment or CLI overrides are used (per request).
"""

SYSTEM_PROMPT = (
    "You are a concise, helpful AI assistant. "
    "Answer accurately. If you are uncertain, say you are unsure. "
    "Prefer brevity unless the user explicitly requests more detail."
)


def build_system_message() -> dict:
    return {"role": "system", "content": SYSTEM_PROMPT}
