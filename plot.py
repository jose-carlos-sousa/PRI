import matplotlib.pyplot as plt
from collections import Counter
import numpy as np
import os
class Plot:
    def __init__(self, card_map : dict, set_map : dict) -> None:
        self.card_map = card_map
        self.set_map = set_map
        
    
    def plot_card_rarity_distribution(self) -> None:
        rarities = []

        # Collect rarities from both monsters and non-monsters
        for card in self.card_map.get('monsters', []) + self.card_map.get('non_monsters', []):
            master_duel = card.get('master_duel', {})
            if master_duel:
              rarity = master_duel.get('rarity')
              if rarity:
                  rarities.append(rarity)

        rarity_counts = Counter(rarities)
        print(rarity_counts)

        if not rarity_counts:
            print("No rarity data found")
            return

        labels, values = zip(*sorted(rarity_counts.items()))

        # Ensure output directory exists
        output_dir = "plots"
        os.makedirs(output_dir, exist_ok=True)
        output_path = os.path.join(output_dir, "card_rarity_distribution.png")

        plt.figure(figsize=(10, 6))
        plt.bar(labels, values, color='skyblue', edgecolor='black')
        plt.xlabel('Rarity')
        plt.ylabel('Number of Cards')
        plt.title('Card Rarity Distribution')
        plt.xticks(rotation=45)
        plt.tight_layout()
        plt.savefig(output_path)
        plt.close()

        print(f"Saved card rarity distribution plot to {output_path}")
    
    def plot_card_attack_distribution(self) -> None:
        attack_values = []

        # Collect attack values from monsters
        for card in self.card_map.get('monsters', []):
            attack = card.get('atk')
            attack_values.append(attack)

        attack_counts = Counter(attack_values)
        print(attack_counts)

        if not attack_counts:
            print("No attack data found")
            return

        labels, values = zip(*sorted(attack_counts.items()))

        # Ensure output directory exists
        output_dir = "plots"
        os.makedirs(output_dir, exist_ok=True)
        output_path = os.path.join(output_dir, "card_attack_distribution.png")

        plt.figure(figsize=(10, 6))
        plt.hist(attack_values, bins=20, color='salmon', edgecolor='black')
        plt.xlabel('Attack Value')
        plt.ylabel('Number of Cards')
        plt.title('Card Attack Distribution')
        plt.tight_layout()
        plt.savefig(output_path)
        plt.close()

        print(f"Saved card attack distribution plot to {output_path}")

    def plot_card_defense_distribution(self) -> None:
        defense_values = []

        # Collect defense values from monsters
        for card in self.card_map.get('monsters', []):
            defense = card.get('def')
            if defense is not None:  # Ensure null values are ignored
                defense_values.append(defense)

        defense_counts = Counter(defense_values)
        print(defense_counts)

        if not defense_counts:
            print("No defense data found")
            return

        labels, values = zip(*sorted(defense_counts.items()))

        # Ensure output directory exists
        output_dir = "plots"
        os.makedirs(output_dir, exist_ok=True)
        output_path = os.path.join(output_dir, "card_defense_distribution.png")

        plt.figure(figsize=(10, 6))
        plt.hist(defense_values, bins=20, color='lightgreen', edgecolor='black')
        plt.xlabel('Defense Value')
        plt.ylabel('Number of Cards')
        plt.title('Card Defense Distribution')
        plt.tight_layout()
        plt.savefig(output_path)
        plt.close()

        print(f"Saved card defense distribution plot to {output_path}")

    def plot_card_level_distribution(self) -> None:
        level_values = []

        # Collect level values from monsters
        for card in self.card_map.get('monsters', []):
            level = card.get('level')
            if level is not None:  # Ensure null values are ignored
                level_values.append(level)

        level_counts = Counter(level_values)
        print(level_counts)

        if not level_counts:
            print("No level data found")
            return

        labels, values = zip(*sorted(level_counts.items()))

        # Ensure output directory exists
        output_dir = "plots"
        os.makedirs(output_dir, exist_ok=True)
        output_path = os.path.join(output_dir, "card_level_distribution.png")

        plt.figure(figsize=(10, 6))
        bars = plt.bar(labels, values, color='violet', edgecolor='black')
        plt.xlabel('Level')
        plt.ylabel('Number of Cards')
        plt.title('Card Level Distribution')
        plt.xticks(range(0, 14), rotation=45)  # Ensure levels 0 to 13 are displayed

        # Add text annotations on top of the bars
        for bar in bars:
            height = bar.get_height()
            plt.text(bar.get_x() + bar.get_width() / 2, height, str(height),
                 ha='center', va='bottom', fontsize=8)

        plt.tight_layout()
        plt.savefig(output_path)
        plt.close()

        print(f"Saved card level distribution plot to {output_path}")

    def plot_descripion_word_distribution(self) -> None:
        """
        Plot distribution of the *word counts* for each card description.
        """
        word_counts_per_card = []

        # Collect word-count for each card's description
        for card in self.card_map.get('monsters', []) + self.card_map.get('non_monsters', []):
            desc = card.get('desc') or ''
            count = len(desc.split())
            word_counts_per_card.append(count)

        if not word_counts_per_card or all(c == 0 for c in word_counts_per_card):
            print("No description data found")
            return

        # Prepare output directory
        output_dir = "plots"
        os.makedirs(output_dir, exist_ok=True)
        output_path = os.path.join(output_dir, "description_word_count_distribution.png")

        plt.figure(figsize=(12, 6))
        
        # Create histogram with fixed bin size of 10
        max_count = max(word_counts_per_card)
        bins = range(0, max_count + 11, 10)  # +11 to ensure last bin is included
        plt.hist(word_counts_per_card, bins=bins, edgecolor='black')
        plt.xlabel('Words in description')
        plt.ylabel('Number of cards')
        plt.title('Distribution of word counts in card descriptions')
        plt.xticks(bins, rotation=45)

        plt.tight_layout()
        plt.savefig(output_path)
        plt.close()

        print(f"Saved description word-count distribution plot to {output_path}")

    def plot_set_count_per_card_distribution(self) -> None:
        set_counts = []

        # Collect number of sets each card appears in
        for card in self.card_map.get('monsters', []) + self.card_map.get('non_monsters', []):
            sets = card.get('set_ids', [])
            set_counts.append(len(sets))

        set_count_freq = Counter(set_counts)
        print(set_count_freq)

        if not set_count_freq:
            print("No set count data found")
            return

        labels, values = zip(*sorted(set_count_freq.items()))

        # Ensure output directory exists
        output_dir = "plots"
        os.makedirs(output_dir, exist_ok=True)
        output_path = os.path.join(output_dir, "set_count_per_card_distribution.png")

        plt.figure(figsize=(10, 6))
        if len(labels) > 30:
            # Use a histogram for better visualization with many columns
            plt.hist(set_counts, bins=30, color='orange', edgecolor='black')
            plt.xlabel('Number of Sets per Card (binned)')
        else:
            # Use a bar chart for fewer columns
            plt.bar(labels, values, color='orange', edgecolor='black')
            plt.xlabel('Number of Sets per Card')
        
        plt.ylabel('Number of Cards')
        plt.title('Distribution of Number of Sets per Card')
        plt.xticks(rotation=45)
        plt.tight_layout()
        plt.savefig(output_path)
        plt.close()

        print(f"Saved set count per card distribution plot to {output_path}")

    def plot_set_card_count_distribution(self) -> None:
        set_card_counts = []

        # get set list

        for set_info in self.set_map.get('sets', []):
            cards = set_info.get('num_of_cards', [])
            set_card_counts.append(cards)

        set_card_count_freq = Counter(set_card_counts)
        print(set_card_count_freq)

        if not set_card_count_freq:
            print("No set card count data found")
            return

        labels, values = zip(*sorted(set_card_count_freq.items()))

        # Ensure output directory exists
        output_dir = "plots"
        os.makedirs(output_dir, exist_ok=True)
        output_path = os.path.join(output_dir, "set_card_count_distribution.png")

        plt.figure(figsize=(10, 6))
        if len(labels) > 30:
            # Use a histogram for better visualization with many columns
            plt.hist(set_card_counts, bins=30, color='purple', edgecolor='black')
            plt.xlabel('Number of Cards in Set (binned)')
        else:
            # Use a bar chart for fewer columns
            plt.bar(labels, values, color='purple', edgecolor='black')
            plt.xlabel('Number of Cards in Set')
        
        plt.ylabel('Number of Sets')
        plt.title('Distribution of Number of Cards per Set')
        plt.xticks(rotation=45)
        plt.tight_layout()
        plt.savefig(output_path)
        plt.close()

        print(f"Saved set card count distribution plot to {output_path}")

    def plot_monster_atk_level_correlation(self) -> None:
        atk_values = []
        level_values = []

        # Collect attack and level values from monsters
        for card in self.card_map.get('monsters', []):
            attack = card.get('atk')
            level = card.get('level')
            if attack is not None and level is not None:
                atk_values.append(attack)
                level_values.append(level)

        if not atk_values or not level_values:
            print("No data found for attack-level correlation")
            return

        # Ensure output directory exists
        output_dir = "plots"
        os.makedirs(output_dir, exist_ok=True)
        output_path = os.path.join(output_dir, "monster_atk_level_correlation.png")

        plt.figure(figsize=(10, 6))
        plt.scatter(level_values, atk_values, alpha=0.5)
        plt.xlabel('Level')
        plt.ylabel('Attack Value')
        plt.title('Monster Attack vs Level Correlation')
        plt.xticks(range(0, 14))  # Ensure levels 0 to 13 are displayed
        plt.tight_layout()
        plt.savefig(output_path)
        plt.close()

        print(f"Saved monster attack-level correlation plot to {output_path}")

    def plot_monster_def_level_correlation(self) -> None:
        def_values = []
        level_values = []

        # Collect defense and level values from monsters
        for card in self.card_map.get('monsters', []):
            defense = card.get('def')
            level = card.get('level')
            if defense is not None and level is not None:
                def_values.append(defense)
                level_values.append(level)

        if not def_values or not level_values:
            print("No data found for defense-level correlation")
            return

        # Ensure output directory exists
        output_dir = "plots"
        os.makedirs(output_dir, exist_ok=True)
        output_path = os.path.join(output_dir, "monster_def_level_correlation.png")

        plt.figure(figsize=(10, 6))
        plt.scatter(level_values, def_values, alpha=0.5)
        plt.xlabel('Level')
        plt.ylabel('Defense Value')
        plt.title('Monster Defense vs Level Correlation')
        plt.xticks(range(0, 14))  # Ensure levels 0 to 13 are displayed
        plt.tight_layout()
        plt.savefig(output_path)
        plt.close()

        print(f"Saved monster defense-level correlation plot to {output_path}")

    def plot_desc_word_count_release_year_correlation(self) -> None:
        word_counts = []
        release_years = []

        # Collect word counts and release years from both monsters and non-monsters
        for card in self.card_map.get('monsters', []) + self.card_map.get('non_monsters', []):
            desc = card.get('desc') or ''
            word_count = len(desc.split())
            release_date = card.get('ocg_date')
            if release_date:
                year = int(release_date.split('-')[0])
                word_counts.append(word_count)
                release_years.append(year)

        if not word_counts or not release_years:
            print("No data found for description word count - release year correlation")
            return

        # Ensure output directory exists
        output_dir = "plots"
        os.makedirs(output_dir, exist_ok=True)
        output_path = os.path.join(output_dir, "desc_word_count_release_year_correlation.png")

        plt.figure(figsize=(10, 6))
        plt.scatter(release_years, word_counts, alpha=0.5)
        
        # Add trend line
        z = np.polyfit(release_years, word_counts, 1)
        p = np.poly1d(z)
        plt.plot(release_years, p(release_years), "r", alpha=0.8)
        
        plt.xlabel('Release Year')
        plt.ylabel('Description Word Count')
        plt.title('Description Word Count vs Release Year Correlation')
        plt.tight_layout()
        plt.savefig(output_path)
        plt.close()

        print(f"Saved description word count - release year correlation plot to {output_path}")

    def plot_effect_count_word_count_correlation(self) -> None:
        effect_counts = []
        word_counts = []

        # Collect effect counts and word counts from both monsters and non-monsters
        for card in self.card_map.get('monsters', []) + self.card_map.get('non_monsters', []):
            effects = card.get('card_effects') or {}
            pendulum_effects = len(effects.get('pendulum_effect', []) or [])
            monster_effects = len(effects.get('monster_effect', []) or [])
            other_effects = len(effects.get('effect', []) or [])
            effect_count = pendulum_effects + monster_effects + other_effects

            desc = card.get('desc') or ''
            word_count = len(desc.split())
            effect_counts.append(effect_count)
            word_counts.append(word_count)

        if not effect_counts or not word_counts:
            print("No data found for effect count - word count correlation")
            return

        # Ensure output directory exists
        output_dir = "plots"
        os.makedirs(output_dir, exist_ok=True)
        output_path = os.path.join(output_dir, "effect_count_word_count_correlation.png")

        plt.figure(figsize=(10, 6))
        plt.scatter(effect_counts, word_counts, alpha=0.5)
        
        # Add trend line
        z = np.polyfit(effect_counts, word_counts, 1)
        p = np.poly1d(z)
        plt.plot(effect_counts, p(effect_counts), "r", alpha=0.8)
        
        plt.xlabel('Effect Count')
        plt.ylabel('Description Word Count')
        plt.title('Effect Count vs Description Word Count Correlation')
        plt.tight_layout()
        plt.savefig(output_path)
        plt.close()

        print(f"Saved effect count - word count correlation plot to {output_path}")
        

    def plot_all_distributions(self) -> None:
        self.plot_card_rarity_distribution()
        self.plot_card_attack_distribution()
        self.plot_card_defense_distribution()
        self.plot_card_level_distribution()
        self.plot_descripion_word_distribution()
        self.plot_set_count_per_card_distribution()
        self.plot_set_card_count_distribution()
        self.plot_monster_atk_level_correlation()
        self.plot_monster_def_level_correlation()
        self.plot_desc_word_count_release_year_correlation()
        self.plot_effect_count_word_count_correlation()


        