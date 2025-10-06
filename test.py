import json
my_map = {}
my_map[0] = None
with open("cards_complete_data.json", "w") as json_file:
    json.dump(my_map, json_file, indent=2)
