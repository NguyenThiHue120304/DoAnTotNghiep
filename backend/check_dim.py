from sentence_transformers import SentenceTransformer

model = SentenceTransformer('bkai-foundation-models/vietnamese-bi-encoder')
vector = model.encode("câu thử nghiệm")
print("Số chiều vector:", len(vector))