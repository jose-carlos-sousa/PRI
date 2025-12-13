from cleaner import Cleaner
#from card_fetcher import run_scraper
from merger import Merger
#from plot import Plot
import json


def main() -> None:
    cleaned_data = Cleaner().run()

    #run_scraper()

    merger = Merger(
        monster_cards=cleaned_data.monsters,
        non_monster_cards=cleaned_data.non_monsters,
        cardsets=cleaned_data.cardsets,
    )
    merger.run()
    card_map = dict()
    set_map = dict()
    with open('documents/card.json', 'r') as f:
        card_map = json.load(f)
    with open('documents/set.json', 'r') as f:
        set_map = json.load(f)

    #plot = Plot(card_map, set_map)
    #plot.plot_all_distributions()

if __name__ == "__main__":
    main()
