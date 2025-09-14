"""Main Flask routes including /chat endpoint."""

from __future__ import annotations

import os
from typing import Any, Dict, List
from flask import request, Blueprint

from models import get_model_and_tokenizer
from .prompt import build_system_message


CHAT_BP = Blueprint("chat", __name__)


class QwenChatbot:
	def __init__(self, model_name: str | None = None, *, force_reload: bool = True):
		# force_reload controls whether the model is re-initialized each instance
		self.force_reload = force_reload
		self.model_name = model_name
		# history always begins with a system message
		self.history: List[Dict[str, str]] = [build_system_message()]

	def _load(self):
		return get_model_and_tokenizer(self.model_name, force_reload=self.force_reload)

	@staticmethod
	def _maybe_extract_mode(user_input: str, explicit_think: bool | None):
		# Priority: explicit_think flag from payload overrides inline tags
		if explicit_think is not None:
			return explicit_think, user_input.replace("/think", "").replace("/no_think", "").strip()
		think = True
		clean = user_input
		if "/no_think" in user_input:
			think = False
			clean = user_input.replace("/no_think", "")
		elif "/think" in user_input:
			think = True
			clean = user_input.replace("/think", "")
		return think, clean.strip()

	def generate_response(self, user_input: str, *, enable_thinking: bool | None = None, max_new_tokens: int = 256):
		tokenizer, model = self._load()

		enable_thinking, cleaned_input = self._maybe_extract_mode(user_input, enable_thinking)

		# Ensure first message is system
		if not self.history or self.history[0].get("role") != "system":
			self.history.insert(0, build_system_message())
		messages = self.history + [{"role": "user", "content": cleaned_input}]
		text = tokenizer.apply_chat_template(
			messages,
			tokenize=False,
			add_generation_prompt=True,
			enable_thinking=enable_thinking,
		)

		inputs = tokenizer([text], return_tensors="pt").to(model.device)
		generated = model.generate(**inputs, max_new_tokens=max_new_tokens)
		output_ids = generated[0][len(inputs.input_ids[0]):].tolist()

		# Attempt to split thinking content from visible content.
		THINK_END_TOKEN_ID = 151668  # Provided in sample logic
		try:
			index = len(output_ids) - output_ids[::-1].index(THINK_END_TOKEN_ID)
		except ValueError:
			index = 0

		thinking_content = tokenizer.decode(output_ids[:index], skip_special_tokens=True).strip("\n")
		content = tokenizer.decode(output_ids[index:], skip_special_tokens=True).strip("\n")

		# Update conversation history
		self.history.append({"role": "user", "content": cleaned_input})
		self.history.append({"role": "assistant", "content": content})

		return {
			"response": content,
			"thinking": thinking_content if enable_thinking else None,
			"history": self.history,
			"meta": {
				"model": self.model_name,
				"max_new_tokens": max_new_tokens,
				"thinking_enabled": enable_thinking,
				"prompt_tokens": len(inputs.input_ids[0]),
				"completion_tokens": len(output_ids),
				"total_tokens": len(inputs.input_ids[0]) + len(output_ids),
			},
		}


def register_chat_routes(app):
	app.register_blueprint(CHAT_BP)


@CHAT_BP.post("/chat")
def chat_endpoint():
	data: Dict[str, Any] = request.get_json(silent=True) or {}
	query = data.get("query")
	if not query or not isinstance(query, str):
		return {"error": "'query' (string) is required"}, 400

	history = data.get("history")  # optional list of dicts
	enable_thinking = data.get("think")  # bool or None
	max_new_tokens = int(data.get("max_new_tokens", 256))  # Reduced from 512 to save memory
	force_reload = bool(data.get("force_reload", True))  # default True per requirement
	model_name = os.getenv("MODEL_NAME", data.get("model_name"))

	bot = QwenChatbot(model_name=model_name, force_reload=force_reload)
	# Restore provided history if valid
	if isinstance(history, list):
		filtered = [m for m in history if isinstance(m, dict) and set(m.keys()) == {"role", "content"}]
		# Guarantee a system message at the start
		if not filtered or filtered[0].get("role") != "system":
			filtered.insert(0, build_system_message())
		bot.history = filtered[-21:]  # system + last 20 messages

	try:
		result = bot.generate_response(query, enable_thinking=enable_thinking, max_new_tokens=max_new_tokens)
		return result, 200
	except Exception as exc:  # pragma: no cover - runtime safety
		return {"error": str(exc)}, 500

