import pandas as pd
import matplotlib.pyplot as plt
from wordcloud import WordCloud

df = pd.read_csv("cards.csv", dtype=str)

text = " ".join(df["desc"].dropna().astype(str))

wordcloud = WordCloud(
    width=1200,
    height=600,
    background_color="white",
    collocations=False
).generate(text)

plt.figure(figsize=(12, 6))
plt.imshow(wordcloud, interpolation="bilinear")
plt.axis("off")
plt.tight_layout()
plt.savefig("cards_wordcloud.png", dpi=200)
plt.show()

print("✅ Word cloud saved as 'cards_wordcloud.png'")
