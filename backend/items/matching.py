import re

MATCH_THRESHOLD = 60

WEIGHT_CATEGORY = 30
WEIGHT_ITEM_NAME = 30
WEIGHT_DESCRIPTION = 20
WEIGHT_LOCATION = 10
WEIGHT_DATE = 10

STOP_WORDS = {
    'the', 'and', 'for', 'with', 'near', 'from', 'was', 'has', 'have',
    'that', 'this', 'into', 'your', 'mine', 'lost', 'found', 'item', 'very',
    'color', 'colour', 'some', 'inside', 'around', 'left', 'about', 'there',
}


def _tokenize(text):
    cleaned = re.sub(r'[^a-z0-9\s]', ' ', str(text or '').lower())
    return {
        word for word in cleaned.split()
        if len(word) >= 2 and word not in STOP_WORDS
    }


def _jaccard(set_a, set_b):
    if not set_a or not set_b:
        return 0.0
    common = len(set_a & set_b)
    union = len(set_a | set_b)
    return common / union if union else 0.0


def calculate_match_score(source, candidate):
    """
    Transparent weighted rule-based matching logic (out of 100):
    - Category: 30
    - Item name similarity: 30
    - Description keywords: 20
    - Location: 10
    - Date closeness: 10
    Threshold for possible match: 60
    """
    if not source or not candidate or source.id == candidate.id:
        return None
    if source.report_type == candidate.report_type:
        return None

    category_score = (
        WEIGHT_CATEGORY if source.category_id == candidate.category_id else 0
    )

    name_a = _tokenize(source.item_name)
    name_b = _tokenize(candidate.item_name)
    name_ratio = _jaccard(name_a, name_b)

    low_a = (source.item_name or '').lower().strip()
    low_b = (candidate.item_name or '').lower().strip()
    substring_bonus = (
        0.65 if (low_a and low_b and (low_a in low_b or low_b in low_a)) else 0.0
    )
    item_name_score = round(WEIGHT_ITEM_NAME * min(1.0, max(name_ratio, substring_bonus)))

    desc_a = _tokenize(f"{source.item_name} {source.description}")
    desc_b = _tokenize(f"{candidate.item_name} {candidate.description}")
    common_keywords = len(desc_a & desc_b)
    denom = max(1, min(len(desc_a), 4))
    desc_score = min(
        WEIGHT_DESCRIPTION,
        round(WEIGHT_DESCRIPTION * min(1.0, common_keywords / denom)),
    )

    location_score = 0
    loc_a = (source.location or '').lower().strip()
    loc_b = (candidate.location or '').lower().strip()
    if loc_a and loc_b:
        if loc_a == loc_b:
            location_score = WEIGHT_LOCATION
        elif loc_a in loc_b or loc_b in loc_a:
            location_score = round(WEIGHT_LOCATION * 0.7)
        elif _jaccard(_tokenize(loc_a), _tokenize(loc_b)) > 0:
            location_score = round(WEIGHT_LOCATION * 0.5)

    date_score = 0
    if source.report_date and candidate.report_date:
        diff_days = abs((source.report_date - candidate.report_date).days)
        if diff_days <= 1:
            date_score = WEIGHT_DATE
        elif diff_days <= 3:
            date_score = 8
        elif diff_days <= 7:
            date_score = 6
        elif diff_days <= 14:
            date_score = 3

    total = category_score + item_name_score + desc_score + location_score + date_score
    return {
        'total': total,
        'breakdown': {
            'category': category_score,
            'item_name': item_name_score,
            'description': desc_score,
            'location': location_score,
            'date': date_score,
        },
    }

