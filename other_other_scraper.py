from botasaurus.request import request, Request
from botasaurus.soupify import soupify
from botasaurus_requests.exceptions import ClientException
import pandas as pd
import json
import re
import os
import time
from urllib.parse import quote, unquote, urlparse

def to_snake_case(s):
    if not s:
        return ''
    s = s.strip().lower()
    s = re.sub(r'[^0-9a-z]+', '_', s)
    s = re.sub(r'_+', '_', s)
    return s.strip('_')

# --- Load CSV once ---
df = pd.read_csv("cards.csv")
df = df[~df['type'].isin(['Skill Card', 'Token'])]
id_to_name = {row['id']: row['name'] for _, row in df.iterrows()}

# --- Safe request using botasaurus ---
def safe_request(request: Request, url, retries=10, delay=3):
    """
    Use botasaurus request object to handle Cloudflare and redirects.
    """
    for i in range(retries):
        try:
            response = request.get(url)  # <-- use botasaurus Request
            if response.status_code == 200:
                return response
            elif response.status_code == 404:
                print(f"[Warning] 404 Not Found for {url}")
                return None
            else:
                print(f"[Warning] Status {response.status_code} for {url}")
        except ClientException as e:
            print(f"[Warning] ClientException on {url} (attempt {i+1}/{retries}): {e}")
        except Exception as e:
            print(f"[Error] Unexpected error for {url}: {e}")
        time.sleep(delay)
    print(f"[Skipped] Giving up on {url} after {retries} attempts.")
    return None

# --- Load existing progress ---
def load_existing_data(filename="novo_novo.json"):
    if os.path.exists(filename):
        with open(filename, "r") as f:
            try:
                return json.load(f)
            except json.JSONDecodeError:
                print("[Warning] Corrupted JSON, starting fresh.")
                return {}
    return {}

@request
def scrape_page(request: Request, data):
    output_file = "novo_novo.json"
    my_other_map = load_existing_data(output_file)

    print(f"Loaded {len(my_other_map)} existing entries.")
    items_to_process = list(id_to_name.items())
    items_to_process.reverse()
    for key, value in items_to_process:

        if str(key) in my_other_map:
            print(f"Skipping {value} — already scraped.")
            continue

        print(f"\nStarted scrape for {value}")
        changed_value = quote(value.replace(' ', '_'))

        card_data = {
            "card_effects": {"pendulum_effect": None, "monster_effect": None, "effect": None},
            "master_duel": {"rarity": None, "craftable": None, "release_date": None, "status": None}
        }

        # --- Main Yugipedia page ---
        url = f"https://yugipedia.com/wiki/{changed_value}"
        response = safe_request(request, url)

        if not response:
            continue

        # Parse the response first
        soup = soupify(response)

        # Now it's safe to find the canonical link
        canonical_link = soup.find('link', rel='canonical')
        if canonical_link:
            parsed_url = urlparse(canonical_link['href'])
            path_parts = parsed_url.path.split('/')
            if len(path_parts) > 2:
                changed_value = path_parts[-1]


        def is_effect_row(tag):
            return tag.name == "tr" and tag.th and tag.th.get_text(strip=True) == "Effect types"

        effect_row = soup.find(is_effect_row)
        if effect_row:
            td = effect_row.find("td")
            if td:
                dl_element = td.find("dl")
                if dl_element:
                    current_category = None
                    for element in dl_element.find_all(["dt", "dd"]):
                        if element.name == "dt":
                            current_category = to_snake_case(element.get_text(strip=True))
                            card_data["card_effects"][current_category] = []
                        elif element.name == "dd" and current_category:
                            card_data["card_effects"][current_category].append(element.get_text(strip=True))
                else:
                    effect_types = [li.get_text(strip=True) for li in td.find_all("li")]
                    if effect_types:
                        row = df[df['id'] == key]
                        card_type = row['type'].values[0] if not row.empty else ''
                        if card_type == 'Pendulum Normal Monster':
                            card_data["card_effects"]["pendulum_effect"] = effect_types
                        elif 'Monster' in card_type:
                            card_data["card_effects"]["monster_effect"] = effect_types
                        else:
                            card_data["card_effects"]["effect"] = effect_types

        # --- Master Duel page ---
        master_duel_url = f"https://yugipedia.com/wiki/{changed_value}_(Master_Duel)"
        print(f"Scraping Master Duel info from: {master_duel_url}")
        md_response = safe_request(request, master_duel_url)
        if not md_response:
          my_other_map[str(key)] = card_data

          # --- Save progress after each card ---
          with open(output_file, "w") as json_file:
            json.dump(my_other_map, json_file, indent=2)
            
          print(f"Saved progress for {value}")
          continue
          

        md_soup = soupify(md_response)
        infocolumn = md_soup.find("div", class_="infocolumn")
        if infocolumn:
            inner_table = infocolumn.find("table", class_="innertable")
            if inner_table:
                for row in inner_table.find_all("tr"):
                    th = row.find("th")
                    td = row.find("td")
                    if th and td:
                        header = th.get_text(strip=True)
                        if header == "Rarity":
                            card_data["master_duel"]["rarity"] = td.get_text(strip=True).split()[0]
                        elif header == "Craftable":
                            card_data["master_duel"]["craftable"] = td.get_text(strip=True)
                        elif header == "Release date":
                            card_data["master_duel"]["release_date"] = td.get_text(strip=True)
                        elif header == "Status":
                            status_div = td.find("div", class_=lambda x: x and "status-" in x)
                            card_data["master_duel"]["status"] = (
                                status_div.get_text(strip=True) if status_div else td.get_text(strip=True)
                            )

        if all(v is None for v in card_data["card_effects"].values()):
            card_data["card_effects"] = None
        if all(v is None for v in card_data["master_duel"].values()):
            card_data["master_duel"] = None

        my_other_map[str(key)] = card_data

        # --- Save progress after each card ---
        with open(output_file, "w") as json_file:
            json.dump(my_other_map, json_file, indent=2)

        print(f"Saved progress for {value}")

    print(f"\n✅ Complete! Total cards processed: {len(my_other_map)}")
    print(f"Data saved to {output_file}")

# Run scraper
scrape_page({})
