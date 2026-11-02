from langchain_google_genai import ChatGoogleGenerativeAI
from dotenv import load_dotenv
import os

load_dotenv()

llm = ChatGoogleGenerativeAI(
    model="gemini-3.6-flash",
    google_api_key=os.getenv("GOOGLE_API_KEY")
)

def get_text(response):
    """Lấy đúng phần chữ trả lời, bỏ qua phần signature kỹ thuật"""
    content = response.content
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        texts = [block["text"] for block in content if isinstance(block, dict) and block.get("type") == "text"]
        return "\n".join(texts)
    return str(content)

response = llm.invoke("Xin chào, bạn là ai?")
print(get_text(response))