import json

# --- Load original JSONs ---
with open("m1-docs/card.json", "r", encoding="utf-8") as f:
    data = json.load(f)

with open("m1-docs/set.json", "r", encoding="utf-8") as f:
    sets_data = json.load(f)

# If the file has a top-level "sets" key, extract the list
if isinstance(sets_data, dict) and "sets" in sets_data:
    sets_data = sets_data["sets"]

flat_docs = []

# --- Build a lookup map for set information ---
set_lookup = {s["id"]: s for s in sets_data}

# --- Function to flatten nested objects ---
def flatten_card(card, is_monster=True):
    flat = card.copy()
    flat["is_monster"] = is_monster
    
    # --- Flatten card_effects ---
    def normalize_effect(value):
        if not value:
            return None
        if isinstance(value, list):
            cleaned = [str(item).strip() for item in value if str(item).strip()]
            return cleaned or None
        if isinstance(value, str):
            parts = [part.strip() for part in value.split("|") if part.strip()]
            return parts or None
        return None

    effects = flat.pop("card_effects", {})
    if effects:
        flat["pendulum_effect"] = normalize_effect(effects.get("pendulum_effect"))
        flat["monster_effect"] = normalize_effect(effects.get("monster_effect"))
        flat["effect"] = normalize_effect(effects.get("effect"))
    else:
        flat["pendulum_effect"] = None
        flat["monster_effect"] = None
        flat["effect"] = None

    # --- Flatten master_duel ---
    master_duel = flat.pop("master_duel", {})
    if master_duel:
        flat["md_rarity"] = master_duel.get("rarity")
        flat["md_craftable"] = master_duel.get("craftable")
        flat["md_date"] = master_duel.get("md_date")
        flat["md_ban"] = master_duel.get("ban_md")
    else:
        flat["md_rarity"] = None
        flat["md_craftable"] = None
        flat["md_date"] = None
        flat["md_ban"] = None

    # --- Replace set_ids with flattened set info ---
    set_ids = flat.pop("set_ids", [])
    sets = [set_lookup[sid] for sid in set_ids if sid in set_lookup]

    # Flatten sets data into separate arrays
    if sets:
        flat["sets_id"] = [s["id"] for s in sets]
        flat["sets_name"] = [s["set_name"] for s in sets]
        flat["sets_code"] = [s["set_code"] for s in sets]
        flat["sets_num_of_cards"] = [s["num_of_cards"] for s in sets]
        flat["sets_tcg_date"] = [s["tcg_date"] for s in sets]
    else:
        flat["sets_id"] = []
        flat["sets_name"] = []
        flat["sets_code"] = []
        flat["sets_num_of_cards"] = []
        flat["sets_tcg_date"] = []

    return flat


# --- Process all cards ---
for card in data.get("monsters", []):
    flat_docs.append(flatten_card(card, is_monster=True))

for card in data.get("non_monsters", []):
    flat_docs.append(flatten_card(card, is_monster=False))

# --- Save flattened JSON ---
with open("cards_flat.json", "w", encoding="utf-8") as f:
    json.dump(flat_docs, f, ensure_ascii=False, indent=2)

print(f"✅ Flattened {len(flat_docs)} cards to cards_flat.json")
