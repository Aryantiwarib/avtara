# from langchain.memory import ConversationSummaryBufferMemory, VectorStoreRetrieverMemory
# from langchain_community.vectorstores import Chroma
# from langchain_community.embeddings import HuggingFaceEmbeddings
# from groq import Groq
# from backend.config import GROQ_API_KEY


# # ------------------ GROQ WRAPPER ------------------

# client = Groq(api_key=GROQ_API_KEY)


# def call_groq(messages):
#     response = client.chat.completions.create(
#         model="llama3-70b-8192",
#         messages=messages,
#         temperature=0.3
#     )
#     return response.choices[0].message.content


# # Minimal wrapper for LangChain memory
# class SimpleLLM:
#     def predict(self, prompt):
#         return call_groq([{"role": "user", "content": prompt}])


# llm = SimpleLLM()


# # ------------------ EMBEDDINGS ------------------

# embeddings = HuggingFaceEmbeddings(
#     model_name="all-MiniLM-L6-v2"
# )


# # ------------------ VECTOR STORE ------------------

# vectorstore = Chroma(
#     collection_name="avatara_facts",
#     embedding_function=embeddings,
#     persist_directory="./chroma_db"
# )

# retriever = vectorstore.as_retriever(search_kwargs={"k": 5})

# vector_memory = VectorStoreRetrieverMemory(
#     retriever=retriever
# )


# # ------------------ CONVERSATION MEMORY ------------------

# conversation_memory = ConversationSummaryBufferMemory(
#     llm=llm,
#     max_token_limit=2000,
#     return_messages=True,
#     memory_key="chat_history"
# )


# # ------------------ FUNCTIONS ------------------

# def add_fact(conversation_id: str, fact: str):
#     vectorstore.add_texts(
#         texts=[fact],
#         metadatas=[{"conversation_id": conversation_id}],
#         ids=[f"{conversation_id}_{hash(fact)}"]
#     )


# def get_relevant_facts(conversation_id: str, query: str):
#     docs = retriever.get_relevant_documents(query)
#     return [doc.page_content for doc in docs]