from langgraph.prebuilt import create_react_agent
from langgraph.checkpoint.memory import MemorySaver
from langchain_groq import ChatGroq
from backend.services.tools import all_tools
from backend.config import GROQ_API_KEY
from backend.agents.prompt import SYSTEM_PROMPT

# Initialize Groq LLM
llm = ChatGroq(
    model="llama-3.3-70b-versatile",
    api_key=GROQ_API_KEY,
    temperature=0.1
)

# Initialize Memory
memory = MemorySaver()

# Create the ReAct agent
jarvis_agent = create_react_agent(
    model=llm,
    tools=all_tools,
    checkpointer=memory,
    prompt=SYSTEM_PROMPT
)

def ask_jarvis(conversation_id: str, text: str) -> str:
    """Entry point to ask the LangGraph agent a question."""
    from langchain_core.messages import AIMessage
    config = {"configurable": {"thread_id": conversation_id}}
    
    # Stream the events from the agent
    final_response = ""
    for event in jarvis_agent.stream({"messages": [("user", text)]}, config):
        for node_name, value in event.items():
            if "messages" in value:
                last_msg = value["messages"][-1]
                if isinstance(last_msg, AIMessage) and last_msg.content:
                    final_response = last_msg.content
    
    if final_response:
        return final_response
    return "I'm not sure how to respond to that."
