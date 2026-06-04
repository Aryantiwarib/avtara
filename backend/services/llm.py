import time
from backend.services.agent import ask_jarvis
from backend.services.system_control import localize_response

def ask_groq(conversation_id: str, user_text: str, detected_lang: str = None) -> str:
    """
    Main entry point for the assistant.
    Passes the input to the LangGraph ReAct agent.
    """
    t0 = time.time()
    
    # 1. Ask the LangGraph agent
    # The agent will automatically decide if it needs to use tools or just chat.
    reply = ask_jarvis(conversation_id, user_text)
    
    # 2. Localize the response if necessary (e.g., to Hindi)
    if detected_lang and detected_lang != "en":
        reply = localize_response(reply, detected_lang)
        
    
    t1 = time.time()
    print(f"LangGraph Agent total time: {t1 - t0:.2f}s")
    
    return reply

def ask_groq_stream(conversation_id: str, user_text: str, detected_lang: str = None):
    """
    For compatibility with the streaming endpoint. 
    It gets the full response from the LangGraph agent and yields it.
    """
    reply = ask_groq(conversation_id, user_text, detected_lang)
    # Split into words to simulate a stream and allow the frontend to process sentences sequentially
    words = reply.split(" ")
    for i, word in enumerate(words):
        if i < len(words) - 1:
            yield word + " "
        else:
            yield word