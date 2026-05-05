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








# import time
# from backend.db.mongo import chat_collection


# def save_message(conversation_id, role, message):
#     chat_collection.insert_one({
#         "conversation_id": conversation_id,
#         "role": role,
#         "message": message,
#         "created_at": time.time()
#     })


# def get_recent_messages(conversation_id, limit=6):
#     msgs = chat_collection.find(
#         {"conversation_id": conversation_id}
#     ).sort("created_at", -1).limit(limit)

#     return list(reversed([
#         {"role": m["role"], "content": m["message"]}
#         for m in msgs
#     ]))


# def get_full_conversation(conversation_id):
#     msgs = chat_collection.find(
#         {"conversation_id": conversation_id}
#     ).sort("created_at", 1)

#     return [
#         {"role": m["role"], "content": m["message"]}
#         for m in msgs
#     ]

















# agents/memory.py

import time
from backend.db.mongo import chat_collection
from backend.services.llm_client import call_llm

# ========== ORIGINAL FUNCTIONS (keep as they were) ==========

def save_message(conversation_id, role, message):
    """Save a message with a timestamp."""
    chat_collection.insert_one({
        "conversation_id": conversation_id,
        "role": role,
        "message": message,
        "created_at": time.time()
    })

def get_recent_messages(conversation_id, limit=6):
    """Get the most recent messages (latest first, then reversed)."""
    msgs = chat_collection.find(
        {"conversation_id": conversation_id}
    ).sort("created_at", -1).limit(limit)
    return list(reversed([
        {"role": m["role"], "content": m["message"]}
        for m in msgs
    ]))

def get_full_conversation(conversation_id):
    """Get all messages in chronological order."""
    msgs = chat_collection.find(
        {"conversation_id": conversation_id}
    ).sort("created_at", 1)
    return [
        {"role": m["role"], "content": m["message"]}
        for m in msgs
    ]

# ========== NEW FUNCTIONS FOR AUTO‑ARCHIVING ==========

def get_message_count(conversation_id: str) -> int:
    """Return total number of messages in a conversation."""
    return chat_collection.count_documents({"conversation_id": conversation_id})

def summarize_old_messages(conversation_id: str, keep_recent: int = 10) -> str:
    """Generate a summary of messages older than the most recent `keep_recent`."""
    all_msgs = list(chat_collection.find({"conversation_id": conversation_id}).sort("created_at", 1))
    if len(all_msgs) <= keep_recent + 1:
        return ""
    old_msgs = all_msgs[:-keep_recent]
    conv_text = "\n".join([f"{m['role']}: {m['message']}" for m in old_msgs])
    prompt = f"Summarize the following conversation in 2-3 sentences. Focus on key topics, decisions, user preferences, and important facts (like folder paths, file names, settings):\n\n{conv_text}"
    summary = call_llm([{"role": "user", "content": prompt}], max_tokens=200, temperature=0.3)
    return summary.strip()

def archive_and_trim(conversation_id: str, keep_recent: int = 10, max_messages_before_archive: int = 60) -> None:
    """Automatically archive old messages when limit is reached."""
    count = get_message_count(conversation_id)
    if count <= max_messages_before_archive:
        return
    summary = summarize_old_messages(conversation_id, keep_recent)
    if not summary:
        return
    all_msgs = list(chat_collection.find({"conversation_id": conversation_id}).sort("created_at", 1))
    keep_ids = [msg["_id"] for msg in all_msgs[-keep_recent:]]
    chat_collection.delete_many({
        "conversation_id": conversation_id,
        "_id": {"$nin": keep_ids}
    })
    chat_collection.insert_one({
        "conversation_id": conversation_id,
        "role": "system",
        "message": f"[Summary of earlier conversation]: {summary}",
        "created_at": time.time()
    })
    print(f"Archived conversation {conversation_id}, kept {keep_recent} messages + summary.")