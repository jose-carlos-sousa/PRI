import json

# Load original JSON
with open("documents/card.json", "r", encoding="utf-8") as f:
    data = json.load(f)

flat_docs = []

# Function to flatten nested objects
def flatten_card(card, is_monster=True):
    flat = card.copy()
    flat["is_monster"] = is_monster
    
    # Flatten card_effects if present
    effects = flat.pop("card_effects", {})
    if effects:
        flat["pendulum_effect"] = effects.get("pendulum_effect")
        # Join monster_effect array into a string for simplicity
        flat["monster_effect"] = "|".join(effects.get("monster_effect", [])) if effects.get("monster_effect") else None
        flat["effect"] = "|".join(effects.get("effect", [])) if effects.get("effect") else None
    else:
        flat["pendulum_effect"] = None
        flat["monster_effect"] = None
        flat["effect"] = None

    # Flatten master_duel if present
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

    return flat

# Process monsters
for card in data.get("monsters", []):
    flat_docs.append(flatten_card(card, is_monster=True))

# Process non-monsters
for card in data.get("non_monsters", []):
    flat_docs.append(flatten_card(card, is_monster=False))

# Save flattened JSON
with open("cards_flat.json", "w", encoding="utf-8") as f:
    json.dump(flat_docs, f, ensure_ascii=False, indent=2)

print(f"Flattened {len(flat_docs)} cards to cards_flat.json")
