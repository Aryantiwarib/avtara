# # backend/services/llm_client.py  -- new 

# import requests
# from backend.config import GROQ_API_KEY

# URL = "https://api.groq.com/openai/v1/chat/completions"
# MODEL = "openai/gpt-oss-20b"   # your model

# def call_llm(messages, max_tokens=500, temperature=0.7):
#     headers = {"Authorization": f"Bearer {GROQ_API_KEY}", "Content-Type": "application/json"}
#     payload = {
#         "model": MODEL,
#         "messages": messages,
#         "max_tokens": max_tokens,
#         "temperature": temperature
#     }
#     r = requests.post(URL, headers=headers, json=payload, timeout=15)
#     if r.status_code != 200:
#         raise Exception(f"Groq error: {r.text}")
#     return r.json()["choices"][0]["message"]["content"]







# backend/services/llm_client.py

import requests
import json
from backend.config import GROQ_API_KEY

URL = "https://api.groq.com/openai/v1/chat/completions"
MODEL = "llama-3.1-8b-instant"   # fast model

def call_llm(messages, max_tokens=500, temperature=0.7):
    """Non‑streaming call (for commands, summaries)."""
    headers = {"Authorization": f"Bearer {GROQ_API_KEY}", "Content-Type": "application/json"}
    payload = {
        "model": MODEL,
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "stream": False
    }
    r = requests.post(URL, headers=headers, json=payload, timeout=15)
    if r.status_code != 200:
        raise Exception(f"Groq error: {r.text}")
    return r.json()["choices"][0]["message"]["content"]

def call_llm_stream(messages, max_tokens=500, temperature=0.7):
    """Generator that yields tokens from Groq streaming API."""
    headers = {"Authorization": f"Bearer {GROQ_API_KEY}", "Content-Type": "application/json"}
    payload = {
        "model": MODEL,
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "stream": True
    }
    response = requests.post(URL, headers=headers, json=payload, stream=True)
    for line in response.iter_lines():
        if line:
            line = line.decode('utf-8')
            if line.startswith('data: '):
                data = line[6:]
                if data == '[DONE]':
                    break
                try:
                    chunk = json.loads(data)
                    content = chunk['choices'][0]['delta'].get('content', '')
                    if content:
                        yield content
                except:
                    pass