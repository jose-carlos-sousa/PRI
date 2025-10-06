import cloudscraper
from bs4 import BeautifulSoup
import pandas as pd
import json
import re


def to_snake_case(s):
    if not s:
        return ''
    s = s.strip().lower()
    # replace any non-alphanumeric characters with underscore
    s = re.sub(r'[^0-9a-z]+', '_', s)
    # collapse multiple underscores
    s = re.sub(r'_+', '_', s)
    return s.strip('_')


df = pd.read_csv("cards.csv")
df = df[~df['type'].isin(['Skill Card', 'Token'])]

my_map = dict()
for index, row in df.iterrows():
    my_map[row['id']] = row['name'] 
scraper = cloudscraper.create_scraper()
my_other_map = dict()
for key, value in my_map.items():
  print(f"started scrape for {value}")
  changed_value = value.replace(' ', '_')
  
  card_data = {
        "card_effects": {
            "pendulum_effect": None,
            "monster_effect": None,
            "effect": None
        },
    "master_duel": {
      "rarity": None,
      "craftable": None,
      "release_date": None,
      "status": None
    }
  }
  
  url = f"https://yugipedia.com/wiki/{changed_value}"
  response = scraper.get(url)
  soup = BeautifulSoup(response.text, "html.parser")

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
                      # Normalize category to snake_case
                      raw_cat = element.get_text(strip=True)
                      current_category = to_snake_case(raw_cat)
                      # Ensure the key exists and is a list
                      card_data["card_effects"][current_category] = []
                  elif element.name == "dd" and current_category:
                      effect_text = element.get_text(strip=True)
                      card_data["card_effects"][current_category].append(effect_text)
          else:
              effect_types = [li.get_text(strip=True) for li in td.find_all("li")]
              if effect_types:
                row = df[ df['id'] == key ]
                card_type = row['type'].values[0] if not row.empty else ''
                if card_type == 'Pendulum Normal Monster':
                    card_data["card_effects"]["pendulum_effect"] = effect_types
                elif 'Monster' in card_type:
                    card_data["card_effects"]["monster_effect"] = effect_types
                else:
                    card_data["card_effects"]["effect"] = effect_types
  
  master_duel_url = f"https://yugipedia.com/wiki/{changed_value}_(Master_Duel)"
  print(f"Scraping Master Duel info from: {master_duel_url}")
  
  md_response = scraper.get(master_duel_url)
  md_soup = BeautifulSoup(md_response.text, "html.parser")
  
  infocolumn = md_soup.find("div", class_="infocolumn")
  if infocolumn:
      inner_table = infocolumn.find("table", class_="innertable")
      if inner_table:
          rows = inner_table.find_all("tr")
          for row in rows:
              th = row.find("th")
              td = row.find("td")
              if th and td:
                  header = th.get_text(strip=True)
                  
                  if header == "Rarity":
                      rarity_text = td.get_text(strip=True).split()[0]  
                      card_data["master_duel"]["rarity"] = rarity_text
                  elif header == "Craftable":
                      card_data["master_duel"]["craftable"] = td.get_text(strip=True)
                  elif header == "Release date":
                      card_data["master_duel"]["release_date"] = td.get_text(strip=True)
                  elif header == "Status":
                      status_div = td.find("div", class_=lambda x: x and "status-" in x)
                      if status_div:
                          card_data["master_duel"]["status"] = status_div.get_text(strip=True)
                      else:
                          card_data["master_duel"]["status"] = td.get_text(strip=True)
  
  if all(value is None for value in card_data["card_effects"].values()):
      card_data["card_effects"] = None
  
  if all(value is None for value in card_data["master_duel"].values()):
      card_data["master_duel"] = None
  
  print(f"Card effects: {card_data['card_effects']}")
  print(f"Master Duel info: {card_data['master_duel']}")
  my_other_map[key] = card_data
print(my_other_map)


with open("cards_complete_data.json", "w") as json_file:
    json.dump(my_other_map, json_file, indent=2)

print(f"Complete card data saved to cards_complete_data.json")
print(f"Total cards processed: {len(my_other_map)}")
