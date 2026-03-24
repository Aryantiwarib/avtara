from pymongo import MongoClient
from backend.config import MONGO_URI

client = MongoClient(MONGO_URI)
db = client["avatara"]

chat_collection = db["messages"]
conversation_collection = db["conversations"]
