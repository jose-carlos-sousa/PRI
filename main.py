from cleaner import Cleaner
from card_scraper import run_scraper
from merger import Merger


def main() -> None:
    cleaned_data = Cleaner().run()

    run_scraper()

    merger = Merger(
        monster_cards=cleaned_data.monsters,
        non_monster_cards=cleaned_data.non_monsters,
        cardsets=cleaned_data.cardsets,
    )
    merger.run()


if __name__ == "__main__":
    main()
