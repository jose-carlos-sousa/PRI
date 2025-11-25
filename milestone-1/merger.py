from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Any, Dict, Iterable, Optional
import os
import json

import pandas as pd


@dataclass
class MergerResult:
    card_output_path: str
    set_output_path: str


class Merger:
    DEFAULT_CARD_EFFECTS: Dict[str, Optional[Any]] = {
        "pendulum_effect": None,
        "monster_effect": None,
        "effect": None,
    }

    DEFAULT_MASTER_DUEL: Dict[str, Optional[Any]] = {
        "rarity": None,
        "craftable": None,
        "release_date": None,
        "status": None,
    }

    def __init__(
        self,
        monster_cards: pd.DataFrame,
        non_monster_cards: pd.DataFrame,
        cardsets: pd.DataFrame,
        fetched_data_path: str = "documents/fetched_data.json",
        card_output_path: str = "documents/card.json",
        set_output_path: str = "documents/set.json",
    ) -> None:
        self.monster_cards = monster_cards.copy()
        self.non_monster_cards = non_monster_cards.copy()
        self.cardsets = cardsets.copy()
        self.fetched_data_path = fetched_data_path
        self.card_output_path = card_output_path
        self.set_output_path = set_output_path
        self.fetched_data = self._load_fetched_data()

    def run(self) -> MergerResult:
        monster_records = self._prepare_records(self.monster_cards)
        non_monster_records = self._prepare_records(self.non_monster_cards)

        card_payload = {
            "monsters": monster_records,
            "non_monsters": non_monster_records,
        }
        self._write_json(self.card_output_path, card_payload)
        print(
            f"Wrote {self.card_output_path} with {len(monster_records)} monsters and {len(non_monster_records)} non-monsters."
        )

        sets_payload = {
            "sets": self._dataframe_to_records(self.cardsets)
        }
        self._write_json(self.set_output_path, sets_payload)
        print(f"Wrote {self.set_output_path} with {len(sets_payload['sets'])} card sets.")

        return MergerResult(self.card_output_path, self.set_output_path)


    def _load_fetched_data(self) -> Dict[str, Dict[str, Any]]:
        if not os.path.exists(self.fetched_data_path):
            print(f"[Warning] {self.fetched_data_path} not found. Continuing without scraped data.")
            return {}
        with open(self.fetched_data_path, "r", encoding="utf-8") as fh:
            data = json.load(fh)
        print(f"Loaded {len(data)} scraped entries from {self.fetched_data_path}.")
        return data

    def _prepare_records(self, dataframe: pd.DataFrame) -> list[Dict[str, Any]]:
        records = dataframe.to_dict(orient="records")
        return [self._enrich_with_scraped_info(record) for record in records]

    def _enrich_with_scraped_info(self, record: Dict[str, Any]) -> Dict[str, Any]:
        card_id = record.get("id")
        scraped_entry = self.fetched_data.get(str(card_id), {})

        card_effects = scraped_entry.get("card_effects")
        record["card_effects"] = self._normalize_with_defaults(
            card_effects,
            self.DEFAULT_CARD_EFFECTS,
        )

        master_duel = scraped_entry.get("master_duel")
        record["master_duel"] = self._normalize_with_defaults(
            master_duel,
            self.DEFAULT_MASTER_DUEL,
        )
        self._finalize_master_duel(record)
        # Ensure internal-only fields are not present in the final JSON
        if 'has_effect' in record:
            record.pop('has_effect', None)
        # Ensure numeric fields that should be integers are cast to int
        self._ensure_int_fields(record, ("atk", "def", "level", "scale", "linkval"))
        return record

    def _ensure_int_fields(self, record: Dict[str, Any], fields: Iterable[str]) -> None:
        """Safely convert given record fields to int when possible.

        - Leaves None as-is.
        - Converts floats (including numpy floats) and numeric strings to int via int(float(value)).
        - Replaces invalid/non-numeric values with None.
        """
        for key in fields:
            if key not in record:
                continue
            value = record.get(key)
            if value is None:
                continue
            try:
                # pandas may give numpy types; float('nan') check
                if pd.isna(value):
                    record[key] = None
                    continue
                # convert numeric-like values to int
                record[key] = int(value)
            except (ValueError, TypeError):
                record[key] = None

    @staticmethod
    def _normalize_with_defaults(
        value: Optional[Dict[str, Any]],
        defaults: Dict[str, Optional[Any]],
    ) -> Optional[Dict[str, Optional[Any]]]:
        if not isinstance(value, dict):
            normalized = defaults.copy()
        else:
            normalized = defaults.copy()
            normalized.update(value)
        if all(item is None for item in normalized.values()):
            return None
        return normalized

    def _dataframe_to_records(self, dataframe: pd.DataFrame) -> list[Dict[str, Any]]:
        return dataframe.to_dict(orient="records")

    def _write_json(self, path: str, payload: Dict[str, Any]) -> None:
        with open(path, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=2)

    def _finalize_master_duel(self, record: Dict[str, Any]) -> None:
        master_duel = record.get("master_duel")
        if not master_duel:
            return

        rarity_value = master_duel.get("rarity")
        if isinstance(rarity_value, str):
            normalized_rarity = rarity_value.split("(", 1)[0].strip()
            master_duel["rarity"] = normalized_rarity or None

        craftable_value = master_duel.get("craftable")
        if isinstance(craftable_value, str):
            normalized_craftable = craftable_value.split("(", 1)[0].strip().lower()
            if normalized_craftable == "yes":
                master_duel["craftable"] = True
            elif normalized_craftable == "no":
                master_duel["craftable"] = False
            else:
                master_duel["craftable"] = None

        if master_duel.get("rarity") is None:
            record["master_duel"] = None
            return
        release_date = master_duel.pop("release_date", None)
        if release_date:
            parsed = self._convert_date_format(release_date)
            if parsed:
                master_duel["md_date"] = parsed
        status = master_duel.pop("status", None)
        if status is not None:
            master_duel["ban_md"] = status

    @staticmethod
    def _convert_date_format(date_str: str) -> Optional[str]:
        try:
            date_obj = datetime.strptime(date_str, "%B %d, %Y")
        except (ValueError, TypeError):
            return None
        return date_obj.strftime("%Y-%m-%d")


__all__ = ["Merger", "MergerResult"]
