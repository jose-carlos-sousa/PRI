import numpy as np
import networkx as nx
import matplotlib.pyplot as plt
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from pathlib import Path

# ---------------- Example card descriptions ----------------
cards = [
    {"name": "Performapal Turn Toad", "text": "[ Pendulum Effect ] \nOnce per turn: You can target 1 face-up monster on the field; switch its current ATK and DEF until the end of this turn.\n[ Monster Effect ] \nOnce per turn, during your Battle Phase (except during the Damage Step): You can target 1 monster you control; change its battle position, and if you do, switch its current ATK and DEF until the end of this turn."},
    {"name": "Panzer Dragon", "text": "1 Machine monster + 1 Dragon monster\r\nIf this card is destroyed and sent to the GY: You can target 1 card on the field; destroy it."},
    {"name": "Pair Cycroid", "text": "2 Machine-Type monsters with the same name\nThis card can attack your opponent directly."},
    {"name": "Performapal Trampolynx", "text": "[ Pendulum Effect ] \nWhen you Pendulum Summon a monster(s): You can target 1 card in either player's Pendulum Zone; return it to the hand. You can only use this effect of \"Performapal Trampolynx\" once per turn.\n[ Monster Effect ] \nWhen this card is Normal Summoned: You can target 1 card in either player's Pendulum Zone; return it to the hand."},
    {"name": "Ancient Gear Golem", "text": "You can send 1 \"Ancient Gear Golem\" from your hand, Deck, or face-up Monster Zone to the GY; immediately after this effect resolves, Normal Summon 1 \"Ancient Gear\" monster. If you Normal or Special Summon \"Ancient Gear Golem\" (except during the Damage Step): You can Special Summon 1 \"Ancient Gear Golem\" from your hand or GY, ignoring its Summoning conditions. You can banish this card from your GY; place 1 \"Ancient Gear\" Continuous Trap from your hand face-up on your field. You can only use each effect of \"Ancient Gear Commander\" once per turn."},
    {"name": "Ancient Gear Dark Golem", "text": "YThis card's name becomes \"Ancient Gear Golem\" while on the field or in the GY. If this card is Normal or Special Summoned: You can add up to 2 cards (\"Ancient Gear\" cards and/or \"Geartown\") from your Deck to your hand, except \"Ancient Gear Dark Golem\", then discard 1 card, also you cannot Set cards for the rest of this turn. You can only use this effect of \"Ancient Gear Dark Golem\" once per turn. If this card attacks, your opponent cannot activate Spell/Trap Cards until the end of the Damage Step."},
    {"name": "Evolzar Dolkka", "text": "2 Level 4 Dinosaur-Type monsters\nDuring either player's turn, when a monster effect activates: You can detach 1 Xyz Material from this card; negate the activation, and if you do, destroy that monster."},
    {"name": "Evolzar Laggia", "text": "2 Level 4 Dinosaur-Type monsters\nDuring either player's turn, when a monster(s) would be Normal or Special Summoned, OR a Spell/Trap Card is activated: You can detach 2 Xyz Materials from this card; negate the Summon or activation, and if you do, destroy that card."},
    {"name": "Performage Trapeze Witch", "text": "2 \"Performage\" monsters\r\nYour opponent cannot target \"Performage\" monsters you control with card effects, also they cannot be destroyed by your card effects. Your opponent's monsters cannot target this card for attacks while you control a \"Performage\" monster other than \"Performage Trapeze Witch\". When an attack is declared involving your \"Performage\" monster and an opponent's monster: You can make that opponent's monster lose 600 ATK."},
    {"name": "Phantom of Yubel", "text": "1 \"Yubel\" monster + 1 Fiend monster with 0 ATK/DEF\r\nMust be Special Summoned (from your Extra Deck) by shuffling the above cards from your hand, field, and/or GY into the Deck/Extra Deck. Cannot be used as Fusion Material. Cannot be destroyed by battle, also you take no damage from battles involving this card. When your opponent activates a monster effect (Quick Effect): You can Tribute this card; the activated effect becomes \"Your opponent destroys 1 \"Yubel\" monster in their hand, Deck, or field\". You can only use this effect of \"Phantom of Yubel\" once per turn."},
    {"name": "Prank-Kids Battle Butler", "text": "\"Prank-Kids Lampsies\" + \"Prank-Kids Dropsies\" + \"Prank-Kids Fansies\"\r\nMust be Fusion Summoned. (Quick Effect): You can Tribute this card; destroy all monsters your opponent controls. If this card in your possession is sent to your GY by your opponent's card: You can target 1 non-Fusion Monster in your GY; Special Summon it. You can only use this effect of \"Prank-Kids Battle Butler\" once per turn."},
    {"name": "Foolish Burial Goods", "text": "Send 1 Spell/Trap from your Deck to the GY. You can only activate 1 \"Foolish Burial Goods\" per turn."},
    {"name": "Foolish Return", "text": "Select 1 card in your opponent's Graveyard. Return it to the Deck."},
    {"name": "Foolish Revival", "text": "Select 1 monster from your opponent's Graveyard, and Special Summon it in face-up Defense Position on your opponent's side of the field."},
    {"name": "Forbidden Apocrypha", "text": "Declare 1 monster card type (Fusion, Synchro, or Xyz); if 2 or more monsters of the declared type are on the field, make each player send all monsters of that type from their field to the GY."},
    {"name": "Forbidden Arts of the Gishki", "text": "This card can be used to Ritual Summon any \"Gishki\" Ritual Monster. You must also Tribute face-up monsters from anywhere on the field, whose total Levels equal the Level of the Ritual Monster you Ritual Summon. Halve the ATK of the monster Ritual Summoned by this effect. You cannot conduct your Battle Phase the turn you activate this card."},
    {"name": "Forbidden Chalice", "text": "Target 1 face-up monster on the field; until the end of this turn, that target gains 400 ATK, but its effects are negated."}
]

# ---------------- Compute TF-IDF embeddings ----------------
texts = [card['text'] for card in cards]
from sklearn.feature_extraction.text import TfidfVectorizer
vectorizer = TfidfVectorizer(stop_words='english', ngram_range=(1,2))  # unigrams + bigrams
tfidf_matrix = vectorizer.fit_transform(texts)
similarity_matrix = cosine_similarity(tfidf_matrix)

# ---------------- Create a graph ----------------
G = nx.Graph()

# Add nodes
for i, card in enumerate(cards):
    G.add_node(card['name'])

# Add edges for similarity > threshold
threshold = 0.2  # TF-IDF similarities are usually lower
for i in range(len(cards)):
    for j in range(i+1, len(cards)):
        if similarity_matrix[i, j] > threshold:
            G.add_edge(cards[i]['name'], cards[j]['name'], weight=similarity_matrix[i, j])

# ---------------- Draw the graph ----------------
pos = nx.spring_layout(G, seed=42)  # layout
edges = G.edges(data=True)
weights = [d['weight']*5 for (u,v,d) in edges]  # scale edge thickness

plt.figure(figsize=(12, 10))
nx.draw_networkx_nodes(G, pos, node_size=2000, node_color='skyblue')
nx.draw_networkx_labels(G, pos, font_size=6, font_weight='bold')
nx.draw_networkx_edges(G, pos, width=weights, edge_color='gray')
plt.title("Yu-Gi-Oh! Card Similarity Graph (TF-IDF)")
plt.axis('off')

# ---------------- Save the graph ----------------
out_dir = Path(__file__).resolve().parent / 'documents'
out_dir.mkdir(parents=True, exist_ok=True)
out_path = out_dir / 'card_similarity_graph_tfidf.png'
plt.savefig(str(out_path), bbox_inches='tight', dpi=150)
print(f"Saved similarity graph to: {out_path}")
