"""
Smart product category suggestion using TF-IDF cosine similarity.
"""
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np
from database import get_connection


def suggest_category(product_name: str, description: str = "") -> dict:
    conn = get_connection()

    categories = conn.execute("SELECT id, name, description FROM categories").fetchall()
    products = conn.execute("""
        SELECT p.name, p.category_id
        FROM products p
        WHERE p.category_id IS NOT NULL
    """).fetchall()

    conn.close()

    if not categories:
        return {"suggested_category_id": None, "suggested_category_name": None, "confidence": 0.0}

    # Build corpus: one document per category
    cat_ids = [c["id"] for c in categories]
    cat_names = [c["name"] for c in categories]

    # Enrich category text with product names belonging to that category
    cat_texts = {}
    for c in categories:
        cat_texts[c["id"]] = f"{c['name']} {c['description'] or ''}"

    for p in products:
        if p["category_id"] in cat_texts:
            cat_texts[p["category_id"]] += f" {p['name']}"

    corpus = [cat_texts[cid] for cid in cat_ids]
    query_text = f"{product_name} {description}".strip()
    corpus.append(query_text)

    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    try:
        tfidf_matrix = vectorizer.fit_transform(corpus)
    except ValueError:
        return {"suggested_category_id": cat_ids[0], "suggested_category_name": cat_names[0], "confidence": 0.1}

    query_vec = tfidf_matrix[-1]
    cat_vecs = tfidf_matrix[:-1]

    similarities = cosine_similarity(query_vec, cat_vecs).flatten()
    best_idx = int(np.argmax(similarities))
    confidence = float(similarities[best_idx])

    return {
        "suggested_category_id": cat_ids[best_idx],
        "suggested_category_name": cat_names[best_idx],
        "confidence": round(confidence, 3),
        "all_scores": [
            {"category_id": cat_ids[i], "category_name": cat_names[i], "score": round(float(similarities[i]), 3)}
            for i in range(len(cat_ids))
        ]
    }
