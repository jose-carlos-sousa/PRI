import spacy

class TextAnalyser:
    def __init__(self, texts):
        """
        texts: a single string or a list of strings (card descriptions)
        """
        self.texts = texts if isinstance(texts, list) else [texts]
        self.nlp = spacy.load("en_core_web_md")

    def keywords_by_pos(self):
        """
        Extracts keywords separated by POS (NOUN, PROPN, VERB)
        Also extracts multi-word phrases (2+ consecutive keywords)
        """
        results = []

        for text in self.texts:
            doc = self.nlp(text)

            # Separate by POS
            nouns = [token.text for token in doc if token.pos_ == "NOUN" and not token.is_stop]
            proper_nouns = [token.text for token in doc if token.pos_ == "PROPN" and not token.is_stop]
            verbs = [token.text for token in doc if token.pos_ == "VERB" and not token.is_stop]

            # Multi-word phrases (2+ consecutive keywords)
            phrases = []
            temp = []
            for token in doc:
                if token.pos_ in ["NOUN", "PROPN", "VERB"] and not token.is_stop:
                    temp.append(token.text)
                else:
                    if temp:
                        if len(temp) > 1:
                            phrases.append(" ".join(temp))
                        temp = []
            if temp and len(temp) > 1:
                phrases.append(" ".join(temp))

            results.append({
                "text": text,
                "nouns": nouns,
                "proper_nouns": proper_nouns,
                "verbs": verbs,
                "phrases": phrases
            })

        return results


card_texts = [
    "If an EARTH Machine monster(s) is Normal or Special Summoned to your field (except during the Damage Step): You can Special Summon this card from your hand, but its original ATK/DEF become halved. You can only use this effect of \"Heavy Freight Train Derricrane\" once per turn. If this card is detached from an Xyz Monster and sent to the GY to activate that monster's effect: You can target 1 card your opponent controls; destroy it."
]
analyser = TextAnalyser(card_texts)
keywords_per_card = analyser.keywords_by_pos()

for i, k in enumerate(keywords_per_card):
    print(f"\nCard {i+1}: {k['text']}")
    print("Nouns:", ", ".join(k['nouns']))
    print("Proper Nouns:", ", ".join(k['proper_nouns']))
    print("Verbs:", ", ".join(k['verbs']))
    print("Multi-word Phrases:", ", ".join(k['phrases']))
