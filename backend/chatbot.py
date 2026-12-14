from langchain_google_genai import ChatGoogleGenerativeAI
from dotenv import load_dotenv
from sqlalchemy.orm import Session
from embedding import search_similar_products
import os
import re
import time


ORDER_INTENT_KEYWORDS = [
    'đặt hàng', 'đặt giúp', 'mua giúp', 'lên đơn', 'giao đến', 'địa chỉ', 'giao tới',
    'giao hàng đến', 'ship đến', 'đặt mua', 'chốt đơn', 'chốt mua', 'hỗ trợ đặt'
]

DETAIL_KEYWORDS = [
    'size', 'kích thước', 'màu', 'màu sắc', 'chất liệu', 'vải',
    'mô tả', 'chi tiết', 'tồn kho', 'còn hàng', 'còn không',
    'giá', 'bao nhiêu', 'phù hợp', 'form', 'kiểu dáng'
]

AMBIGUOUS_KEYWORDS = [
    'cái này', 'cái đó', 'sản phẩm này', 'sản phẩm đó',
    'mẫu này', 'mẫu đó', 'chiếc này', 'chiếc đó',
    'nó', 'còn mẫu đó', 'còn cái đó'
]


def detect_order_intent(question: str) -> bool:
    text = (question or '').lower()
    return any(kw in text for kw in ORDER_INTENT_KEYWORDS)


def extract_price_limit(question: str):
    """
    Trích xuất ràng buộc giá nhưng tránh hiểu nhầm các con số như size 2/3,
    số lượng màu... thành giá tiền.
    """
    text = (question or '').lower()

    number_pattern = r'(\d+(?:[.,]\d+)?)\s*(nghìn|ngàn|k|triệu|đ|vnđ|đồng)?'

    matches = list(re.finditer(number_pattern, text))
    if not matches:
        return None

    price_words = [
        'giá', 'tầm', 'khoảng', 'ngân sách', 'budget',
        'dưới', 'trên', 'tối đa', 'tối thiểu',
        'không quá', 'trở lên', 'đổ lại'
    ]

    # Ưu tiên match có đơn vị tiền.
    selected = None
    for match in matches:
        unit = match.group(2)
        if unit in ('nghìn', 'ngàn', 'k', 'triệu', 'đ', 'vnđ', 'đồng'):
            selected = match
            break

        left = max(0, match.start() - 18)
        right = min(len(text), match.end() + 18)
        nearby = text[left:right]

        if any(word in nearby for word in price_words):
            selected = match
            break

    if selected is None:
        return None

    number = float(selected.group(1).replace(',', '.'))
    unit = selected.group(2)

    if unit in ('nghìn', 'ngàn', 'k'):
        number *= 1_000
    elif unit == 'triệu':
        number *= 1_000_000

    if any(kw in text for kw in ['dưới', 'không quá', 'tối đa', 'ít hơn', 'đổ lại']):
        return ('<=', number)

    if any(kw in text for kw in ['trở lên', 'trên', 'tối thiểu']):
        return ('>=', number)

    # "tầm 500k", "khoảng 500k" -> cho sai số vừa phải.
    if any(kw in text for kw in ['tầm', 'khoảng', 'ngân sách', 'budget']):
        return ('<=', number * 1.2)

    # Có đơn vị tiền nhưng không có toán tử -> xem như ngân sách tương đối.
    if unit in ('nghìn', 'ngàn', 'k', 'triệu', 'đ', 'vnđ', 'đồng'):
        return ('<=', number * 1.2)

    return None


load_dotenv()

llm = ChatGoogleGenerativeAI(
    model="gemini-3.6-flash",
    google_api_key=os.getenv("GOOGLE_API_KEY")
)


def get_text(response) -> str:
    """Lấy phần text từ response của Gemini."""
    content = response.content

    if isinstance(content, str):
        return content.strip()

    if isinstance(content, list):
        texts = []
        for block in content:
            if isinstance(block, dict) and block.get("type") == "text":
                text = block.get("text")
                if text:
                    texts.append(text)
        return "\n".join(texts).strip()

    return str(content).strip()


def invoke_llm(prompt: str, retries: int = 1):
    """
    Gọi Gemini có retry nhẹ cho lỗi tạm thời.
    Lỗi quota/rate-limit được trả ra ngay để WebSocket xử lý,
    tránh treo hoặc retry vô hạn.
    """
    for attempt in range(retries + 1):
        try:
            return llm.invoke(prompt)
        except Exception as exc:
            message = str(exc).lower()
            is_rate_limit = any(
                token in message
                for token in ['429', 'quota', 'rate limit', 'resource exhausted']
            )

            if is_rate_limit or attempt >= retries:
                raise

            time.sleep(1.2)


def _get_role(msg):
    if isinstance(msg, dict):
        return msg.get("role")
    return getattr(msg, "role", None)


def _get_content(msg):
    if isinstance(msg, dict):
        return msg.get("content", "")
    return getattr(msg, "content", "")


def build_history_text(history) -> str:
    """Chỉ đưa tối đa 8 tin gần nhất vào prompt."""
    if not history:
        return "Chưa có lịch sử trò chuyện trước đó."

    lines = []

    for msg in history[-8:]:
        role = _get_role(msg)
        content = _get_content(msg)

        if not content:
            continue

        speaker = "Khách hàng" if role == "user" else "Trợ lý"
        lines.append(f"{speaker}: {content}")

    return "\n".join(lines) if lines else "Chưa có lịch sử trò chuyện trước đó."


def build_context_text(products) -> str:
    """Ghép sản phẩm được Retrieval trả về thành context cho Gemini."""
    if not products:
        return "Không có sản phẩm nào phù hợp trong cửa hàng."

    lines = []

    for p in products:
        lines.append(
            f"- {p.name} | Giá: {p.price:,.0f} đồng | "
            f"Tồn kho: {p.stock} | Mô tả: {p.description or 'Không có mô tả'}"
        )

    return "\n".join(lines)


def should_use_conversation_context(question: str, history) -> bool:
    if not history:
        return False

    text = (question or "").lower()

    return (
        any(word in text for word in AMBIGUOUS_KEYWORDS)
        or any(word in text for word in DETAIL_KEYWORDS)
        or len(text.split()) <= 6
    )


def extract_recent_search_context(history) -> str:
    """
    Không gọi thêm Gemini chỉ để rewrite query.
    Dùng vài tin gần nhất làm ngữ cảnh cho bước Retrieval.
    Cách này giảm một lần gọi LLM cho mỗi lượt chat và vẫn xử lý được
    các câu hỏi kiểu "mẫu này còn size gì?".
    """
    if not history:
        return ""

    chunks = []

    for msg in history[-4:]:
        content = _get_content(msg)
        if content:
            chunks.append(content)

    return " ".join(chunks)


def ask_chatbot(question: str, db: Session, history=None) -> dict:
    history = history or []
    question = (question or "").strip()

    if not question:
        return {
            "answer": "Bạn nhập câu hỏi giúp mình nhé!",
            "products": []
        }

    history_text = build_history_text(history)

    if detect_order_intent(question):
        return {
            "answer": (
                "Dạ, để đặt hàng chính xác và an toàn nhất, bạn vui lòng thêm sản phẩm vào giỏ hàng "
                "và hoàn tất tại trang Thanh toán trên website nhé. Sau khi đặt xong, đơn hàng sẽ "
                "hiển thị trong mục \"Đơn hàng của tôi\". Mình vẫn có thể tư vấn thêm sản phẩm cho bạn!"
            ),
            "products": []
        }

    price_filter = extract_price_limit(question)

    # Retrieval vẫn dùng semantic search, nhưng không gọi thêm một request Gemini
    # để expand query ở mọi lượt chat.
    search_text = question

    if should_use_conversation_context(question, history):
        recent_context = extract_recent_search_context(history)
        if recent_context:
            search_text = f"{question}. Ngữ cảnh trước đó: {recent_context}"

    text_lower = question.lower()

    focused = (
        bool(history)
        and (
            any(word in text_lower for word in DETAIL_KEYWORDS)
            or any(word in text_lower for word in AMBIGUOUS_KEYWORDS)
        )
    )

    top_k = 1 if focused else 5

    relevant_products = search_similar_products(
        search_text,
        db,
        top_k=top_k,
        max_distance=0.78,
        price_filter=price_filter
    )

    context_text = build_context_text(relevant_products)

    prompt = f"""Bạn là trợ lý tư vấn bán hàng thân thiện của một cửa hàng thời trang trực tuyến.

Lịch sử trò chuyện gần đây:
{history_text}

Thông tin sản phẩm được Retrieval từ cơ sở dữ liệu:
{context_text}

Câu hỏi mới nhất của khách hàng:
{question}

Yêu cầu trả lời:
- Trả lời bằng tiếng Việt, tự nhiên, thân thiện, khoảng 2-5 câu.
- Phải tận dụng ngữ cảnh hội thoại trước đó.
- Chỉ sử dụng thông tin sản phẩm có trong context ở trên.
- Không tự bịa tên sản phẩm, giá, màu, size, chất liệu, tồn kho hoặc chính sách mà context không có.
- Nếu khách đang hỏi tiếp về sản phẩm đã nói ở trước đó, hãy hiểu câu hỏi theo ngữ cảnh nhưng chỉ khẳng định thông tin có trong context.
- Nếu context không có sản phẩm phù hợp, nói rõ chưa tìm thấy sản phẩm phù hợp và hỏi khách thêm nhu cầu.
- Không trả lời vòng vo và không nói về kỹ thuật RAG/Gemini/API."""

    response = invoke_llm(prompt, retries=1)
    answer_text = get_text(response)

    if not answer_text:
        answer_text = "Xin lỗi, mình chưa tạo được câu trả lời. Bạn thử hỏi lại giúp mình nhé."

    return {
        "answer": answer_text,
        "products": relevant_products
    }
