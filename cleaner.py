from __future__ import annotations

from dataclasses import dataclass
from typing import Dict

import pandas as pd


@dataclass
class CleanedData:
    monsters: pd.DataFrame
    non_monsters: pd.DataFrame
    cardsets: pd.DataFrame


class Cleaner:
    """Prepare card, set, and variant datasets for downstream processing."""

    def __init__(
        self,
        cards_path: str = "input_files/cards.csv",
        cards_cardsets_path: str = "input_files/cards_cardsets.csv",
        variants_path: str = "input_files/cards_variants.csv",
        cardsets_path: str = "input_files/cardsets.csv",
        excluded_types: tuple[str, ...] = ("Skill Card", "Token"),
        excluded_ids: tuple[int, ...] = (101206080,),
    ) -> None:
        self.cards_path = cards_path
        self.cards_cardsets_path = cards_cardsets_path
        self.variants_path = variants_path
        self.cardsets_path = cardsets_path
        self.excluded_types = excluded_types
        self.excluded_ids = set(excluded_ids)

    def run(self) -> CleanedData:
        cards_df = pd.read_csv(self.cards_path)
        cards_cardsets_df = pd.read_csv(self.cards_cardsets_path)
        variants_df = pd.read_csv(self.variants_path)
        cardsets_df = pd.read_csv(self.cardsets_path)

        cards_df = cards_df[~cards_df['type'].isin(self.excluded_types)]
        
        cards_df = cards_df.drop(columns=['has_effect'], errors='ignore')
        print(f"len before is {len(cards_df)}")
        if self.excluded_ids:
            print("hitting excluded ids")
            cards_df = cards_df[~cards_df['id'].isin(self.excluded_ids)]
        print(f"len after is {len(cards_df)}")
        original_cards_df = pd.read_csv(self.cards_path)
        
        removed_card_ids = set(original_cards_df['id']) - set(cards_df['id'])
        cards_cardsets_filtered = cards_cardsets_df[~cards_cardsets_df['card_id'].isin(removed_card_ids)]
        variants_df = variants_df[~variants_df['original'].isin(removed_card_ids)]

        cards_df = cards_df.drop(
            columns=['views', 'viewsweek', 'upvotes', 'downvotes', 'treated_as', 'konami_id'],
            errors='ignore'
        )

        for column in ('ban_tcg', 'ban_ocg', 'ban_goat'):
            if column in cards_df.columns:
                cards_df[column] = cards_df[column].fillna('Unlimited')

        if 'staple' in cards_df.columns:
            cards_df['staple'] = cards_df['staple'].apply(lambda x: x == 'Yes')

        if 'has_effect' in cards_df.columns:
            cards_df['has_effect'] = cards_df['has_effect'].apply(lambda x: x == 1)

        monster_cards_df = cards_df[cards_df['type'].str.contains('Monster', na=False)]
        non_monster_cards_df = cards_df[~cards_df['type'].str.contains('Monster', na=False)]

        non_monster_drop_cols = ['atk', 'def', 'level', 'attribute', 'scale', 'linkval', 'linkmarkers', 'has_effect']
        non_monster_cards_df = non_monster_cards_df.drop(
            columns=[c for c in non_monster_drop_cols if c in non_monster_cards_df.columns]
        )
        if 'race' in non_monster_cards_df.columns:
            non_monster_cards_df = non_monster_cards_df.rename(columns={'race': 'property'})

        card_id_to_sets: Dict[int, list[str]] = (
            cards_cardsets_filtered.groupby('card_id')['set_id']
            .apply(list)
            .to_dict()
        )

        def set_ids_for(card_id: int) -> list[str]:
            return card_id_to_sets.get(card_id, [])

        monster_export = monster_cards_df.copy()
        monster_export['set_ids'] = monster_export['id'].apply(set_ids_for)
        monster_export = monster_export.astype(object).where(monster_export.notna(), None)

        non_monster_export = non_monster_cards_df.copy()
        non_monster_export['set_ids'] = non_monster_export['id'].apply(set_ids_for)
        non_monster_export = non_monster_export.astype(object).where(non_monster_export.notna(), None)

        cardsets_export = cardsets_df.copy()
        cardsets_export = cardsets_export.astype(object).where(cardsets_export.notna(), None)

        print(
            "Cleaner prepared",
            f"{len(monster_export)} monster cards,",
            f"{len(non_monster_export)} non-monster cards,",
            f"and {len(cardsets_export)} card sets.",
        )

        return CleanedData(
            monsters=monster_export,
            non_monsters=non_monster_export,
            cardsets=cardsets_export,
        )


__all__ = ["Cleaner", "CleanedData"]

