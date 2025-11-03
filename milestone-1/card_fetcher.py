from botasaurus.request import request, Request
from botasaurus_requests.exceptions import ClientException
from bs4 import BeautifulSoup
from pathlib import Path
import pandas as pd
import json
import time
import re
import os
from urllib.parse import quote, urlparse

class CardApiFetcher:
    def __init__(
        self,
        request: Request,
        cards_path: str = "input_files/cards.csv",
        output_file: str = "documents/fetched_data.json",
        non_existent_ids: tuple[int, ...] = (101206080,)
    ):
        self.request = request
        self.base_path = Path(__file__).resolve().parent
        self.cards_path = (self.base_path / cards_path).resolve()
        if not self.cards_path.exists():
            raise FileNotFoundError(f"cards CSV not found at {self.cards_path}")

        self.output_path = (self.base_path / output_file).resolve()
        self.output_path.parent.mkdir(parents=True, exist_ok=True)

        # Load cards, skipping tokens and skills
        self.cards_df = pd.read_csv(self.cards_path)
        self.cards_df = self.cards_df[~self.cards_df['type'].isin(['Skill Card', 'Token'])]
        if non_existent_ids:
            self.cards_df = self.cards_df[~self.cards_df['id'].isin(non_existent_ids)]
        self.id_to_name = {row['id']: row['name'] for _, row in self.cards_df.iterrows()}
        self.data = self._load_existing_data()

        print(f"Loaded {len(self.data)} existing entries from {self.output_path}.")

    @staticmethod
    def to_snake_case(value: str) -> str:
        if not value:
            return ''
        value = value.strip().lower()
        value = re.sub(r'[^0-9a-z]+', '_', value)
        value = re.sub(r'_+', '_', value)
        return value.strip('_')

    def _load_existing_data(self):
        if self.output_path.exists():
            with open(self.output_path, "r") as f:
                try:
                    return json.load(f)
                except json.JSONDecodeError:
                    print(f"[Warning] {self.output_path} is corrupted. Starting fresh.")
        return {}

    def _save_progress(self):
        with open(self.output_path, "w") as json_file:
            json.dump(self.data, json_file, indent=2)

    def _safe_api_request(self, page: str, retries=5, delay=3):
        """Fetches page HTML from MediaWiki API instead of full website."""
        api_url = "https://yugipedia.com/api.php"
        params = {
            "action": "parse",
            "page": page,
            "prop": "text",
            "format": "json"
        }
        for attempt in range(1, retries + 1):
            try:
                response = self.request.get(api_url, params=params)
                if response.status_code == 200:
                    data = response.json()
                    print(f"data: {data}")
                    if "parse" in data and "text" in data["parse"]:
                        html = data["parse"]["text"]["*"]
                        return BeautifulSoup(html, "html.parser")
                    return None
                elif response.status_code == 404:
                    print(f"[Info] 404 for page {page}")
                    return None
            except ClientException as exc:
                print(f"[Warning] API request failed ({attempt}/{retries}): {exc}")
            except Exception as exc:
                print(f"[Error] Unexpected API error for {page}: {exc}")
            time.sleep(delay)
        print(f"[Skipped] Giving up on {page} after {retries} attempts.")
        return None

    def _extract_effects(self, soup, card_id):
        effects = {
            "pendulum_effect": None,
            "monster_effect": None,
            "effect": None
        }

        def is_effect_row(tag):
            return tag.name == "tr" and tag.th and tag.th.get_text(strip=True) == "Effect types"

        effect_row = soup.find(is_effect_row)
        if not effect_row:
            return effects

        td = effect_row.find("td")
        if not td:
            return effects

        dl_element = td.find("dl")
        if dl_element:
            current_category = None
            for element in dl_element.find_all(["dt", "dd"]):
                if element.name == "dt":
                    current_category = self.to_snake_case(element.get_text(strip=True))
                    effects[current_category] = []
                elif element.name == "dd" and current_category:
                    effects[current_category].append(element.get_text(strip=True))
        else:
            effect_types = [li.get_text(strip=True) for li in td.find_all("li")]
            if effect_types:
                row = self.cards_df[self.cards_df['id'] == card_id]
                card_type = row['type'].values[0] if not row.empty else ''
                if card_type == 'Pendulum Normal Monster':
                    effects["pendulum_effect"] = effect_types
                elif 'Monster' in card_type:
                    effects["monster_effect"] = effect_types
                else:
                    effects["effect"] = effect_types
        return effects

    def _extract_master_duel(self, soup):
        master_duel = {
            "rarity": None,
            "craftable": None,
            "release_date": None,
            "status": None
        }

        infocolumn = soup.find("div", class_="infocolumn")
        if not infocolumn:
            return None

        inner_table = infocolumn.find("table", class_="innertable")
        if not inner_table:
            return None

        for row in inner_table.find_all("tr"):
            th = row.find("th")
            td = row.find("td")
            if not (th and td):
                continue

            header = th.get_text(strip=True)
            if header == "Rarity":
                master_duel["rarity"] = td.get_text(strip=True).split()[0]
            elif header == "Craftable":
                master_duel["craftable"] = td.get_text(strip=True)
            elif header == "Release date":
                master_duel["release_date"] = td.get_text(strip=True)
            elif header == "Status":
                status_div = td.find("div", class_=lambda x: x and "status-" in x)
                master_duel["status"] = status_div.get_text(strip=True) if status_div else td.get_text(strip=True)
        return master_duel

    def run(self):
        for card_id, card_name in self.id_to_name.items():
            key = str(card_id)
            if key in self.data:
                continue

            print(f"\nStarted scrape for {card_name}")
            changed_value = quote(card_name.replace(' ', '_').replace('#', ''))

            card_data = {
                "card_effects": {"pendulum_effect": None, "monster_effect": None, "effect": None},
                "master_duel": {"rarity": None, "craftable": None, "release_date": None, "status": None}
            }

            # --- MAIN PAGE (via API) ---
            soup = self._safe_api_request(changed_value)
            if not soup:
                continue

            # handle redirects and get correct page name
            redirect_link = soup.select_one('.redirectText a')
            if redirect_link:
                href = redirect_link.get('href', '')
                path_parts = href.split('/')
                if path_parts:
                    changed_value = path_parts[-1]
                    soup = self._safe_api_request(changed_value)
            print(f"Using page: {changed_value}")
            card_effects = self._extract_effects(soup, card_id)
            card_data["card_effects"] = None if not any(card_effects.values()) else card_effects

            # --- MASTER DUEL PAGE (via API) ---
            md_page = f"{changed_value}_(Master_Duel)"
            print(f"Scraping Master Duel info from API: {md_page}")
            md_soup = self._safe_api_request(md_page)
            master_duel = self._extract_master_duel(md_soup) if md_soup else None
            if isinstance(master_duel, dict) and not any(master_duel.values()):
                master_duel = None
            card_data["master_duel"] = master_duel

            self.data[key] = card_data
            self._save_progress()
            print(f"Saved progress for {card_name}")

        print(f"\n✅ Complete! Total cards processed: {len(self.data)}")
        print(f"Data saved to {self.output_path}")


@request
def scrape_api(request: Request, data):
    scraper = CardApiFetcher(request)
    scraper.run()


def run_scraper():
    """Entry point used by the pipeline."""
    scrape_api({})


if __name__ == "__main__":
    scrape_api({})
