import pandas as pd

# Read original csv files

cards_df = pd.read_csv('cards.csv')
cards_cardsets_df = pd.read_csv('cards_cardsets.csv')
variants_df = pd.read_csv('cards_variants.csv')
carsets_df = pd.read_csv('cardsets.csv')


# Remove cards with descriptions that are too small

cards_df_filtered = cards_df[cards_df['desc'].apply(lambda x: len(str(x).split()) >= 40 if pd.notna(x) else False)]

# Remove cards with unrelated types (Skill Cards and Tokens)

cards_df_filtered = cards_df_filtered[~cards_df_filtered['type'].isin(['Skill Card', 'Token'])]

print(len(cards_df_filtered))


# Get the removed card ids and remove them from cards_cardsets_df

removed_card_ids = set(cards_df['id']) - set(cards_df_filtered['id'])
cards_cardsets_df_filtered = cards_cardsets_df[~cards_cardsets_df['card_id'].isin(removed_card_ids)]

print(len(removed_card_ids))
print(len(cards_cardsets_df))
print(len(cards_cardsets_df_filtered))

# about half of the file was cut, since older cards with little text have been in many cardsets


# Do the same for cards_variants

variants_df_filtered = variants_df[~variants_df['original'].isin(removed_card_ids)]

print(len(variants_df))
print(len(variants_df_filtered))

# variants are mostly given to old/legacy cards, so it makes sense that most were removed


# Remove unneeded columns from cards_df_filtered

cards_df_filtered = cards_df_filtered.drop(columns=['views', 'viewsweek', 'upvotes', 'downvotes', 'treated_as', 'konami_id'])

# Fill null ban statuses with "Unlimited" to reflect the correct naming convention

cards_df_filtered['ban_tcg'] = cards_df_filtered['ban_tcg'].fillna('Unlimited')
cards_df_filtered['ban_ocg'] = cards_df_filtered['ban_ocg'].fillna('Unlimited')
cards_df_filtered['ban_goat'] = cards_df_filtered['ban_goat'].fillna('Unlimited')

# Change the "staple" column to bool

cards_df_filtered['staple'] = cards_df_filtered['staple'].apply(lambda x: True if x == 'Yes' else False)

# Change "has_effect" column to bool

cards_df_filtered['has_effect'] = cards_df_filtered['has_effect'].apply(lambda x: True if x == 1 else False)


# Separate Monster Cards from the rest

monster_cards_df = cards_df_filtered[cards_df_filtered['type'].str.contains('Monster')]
non_monster_cards_df = cards_df_filtered[~cards_df_filtered['type'].str.contains('Monster')]

test_df = monster_cards_df + non_monster_cards_df

print(len(monster_cards_df))
print(len(non_monster_cards_df))
print(len(test_df))


# Remove monster related columns from non_monster_cards_df

non_monster_cards_df = non_monster_cards_df.drop(columns=['atk', 'def', 'level', 'attribute', 'scale', 'linkval', 'linkmarkers', 'has_effect'])

# We also rename "race" to "property" to reflect the correct wording of Spell and Trap cards

non_monster_cards_df = non_monster_cards_df.rename(columns={'race': 'property'})

print(non_monster_cards_df.head())