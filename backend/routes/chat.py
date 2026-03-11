from flask import Blueprint, request, jsonify
from backend.services.llm import ask_groq

chat_bp = Blueprint("chat", __name__)

@chat_bp.route("/chat", methods=["POST"])
def chat():
    data = request.json
    conversation_id = data["conversation_id"]
    text = data["text"]

    reply = ask_groq(conversation_id, text)
    return jsonify({"reply": reply})



