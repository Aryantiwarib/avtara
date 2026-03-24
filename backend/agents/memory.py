# from backend.db.mongo import chat_collection

# def save_message(conversation_id, role, message):
#     chat_collection.insert_one({
#         "conversation_id": conversation_id,
#         "role": role,
#         "message": message
#     })

# def get_recent(conversation_id, limit=10):
#     msgs = chat_collection.find(
#         {"conversation_id": conversation_id}
#     ).sort("_id", -1).limit(limit)

#     return list(reversed([
#         {"role": m["role"], "content": m["message"]}
#         for m in msgs
#     ]))







# import time
# import tiktoken
# from backend.db.mongo import chat_collection

# # Rough token limit for llama-3.1-8b-instant (8k context, leave 1k for response)
# MAX_HISTORY_TOKENS = 7000

# def save_message(conversation_id, role, message):
#     """Save a message with a timestamp."""
#     chat_collection.insert_one({
#         "conversation_id": conversation_id,
#         "role": role,
#         "message": message,
#         "created_at": time.time()  # for session expiry
#     })

# def get_recent_token_aware(conversation_id, max_tokens=MAX_HISTORY_TOKENS):
#     """Retrieve recent messages, trimming oldest to stay within token limit."""
#     # Fetch all messages for this conversation, oldest first
#     msgs = list(chat_collection.find(
#         {"conversation_id": conversation_id}
#     ).sort("created_at", 1))  # 1 = ascending (oldest first)

#     # Use tiktoken for token counting (compatible with most LLMs)
#     enc = tiktoken.get_encoding("cl100k_base")  # or use model-specific

#     selected = []
#     total_tokens = 0
#     # Traverse from newest to oldest, but we'll build oldest-first list
#     for m in reversed(msgs):  # newest first
#         tokens = len(enc.encode(m["message"]))
#         if total_tokens + tokens > max_tokens:
#             break
#         selected.insert(0, {"role": m["role"], "content": m["message"]})
#         total_tokens += tokens
#     return selected

# # Optional: keep old function for compatibility
# def get_recent(conversation_id, limit=10):
#     msgs = chat_collection.find(
#         {"conversation_id": conversation_id}
#     ).sort("_id", -1).limit(limit)
#     return list(reversed([
#         {"role": m["role"], "content": m["message"]}
#         for m in msgs
#     ]))








import time
from backend.db.mongo import chat_collection


def save_message(conversation_id, role, message):
    chat_collection.insert_one({
        "conversation_id": conversation_id,
        "role": role,
        "message": message,
        "created_at": time.time()
    })


def get_recent_messages(conversation_id, limit=6):
    msgs = chat_collection.find(
        {"conversation_id": conversation_id}
    ).sort("created_at", -1).limit(limit)

    return list(reversed([
        {"role": m["role"], "content": m["message"]}
        for m in msgs
    ]))


def get_full_conversation(conversation_id):
    msgs = chat_collection.find(
        {"conversation_id": conversation_id}
    ).sort("created_at", 1)

    return [
        {"role": m["role"], "content": m["message"]}
        for m in msgs
    ]