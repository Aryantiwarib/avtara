import re
from backend.services.llm import call_llm

def generate_code(prompt: str, language: str = "python") -> str:
    """Generate code using the LLM based on a natural language description."""
    system_msg = f"You are a helpful coding assistant. Generate ONLY the {language} code without any explanations, comments, or markdown formatting. Just the raw code."
    user_msg = f"Write {language} code to: {prompt}"
    messages = [
        {"role": "system", "content": system_msg},
        {"role": "user", "content": user_msg}
    ]
    # Use low temperature for deterministic output
    code = call_llm(messages, max_tokens=1000, temperature=0.2)
    # Remove any markdown code fences if present
    code = re.sub(r'^```\w*\n?', '', code)
    code = re.sub(r'\n?```$', '', code)
    return code.strip()