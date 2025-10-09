import pandas as pd

import matplotlib.pyplot as plt

def analyze_card_descriptions(data_path):
  # Read the CSV file (assuming data is in CSV format)
  df = pd.read_csv(data_path)
  
  # Calculate word count in descriptions
  df['word_count'] = df['description'].str.split().str.len()
  
  # Create word count distribution plot
  plt.figure(figsize=(10, 6))
  plt.hist(df['word_count'], bins=30, edgecolor='black')
  plt.title('Distribution of Word Count in Card Descriptions')
  plt.xlabel('Number of Words')
  plt.ylabel('Frequency')
  plt.grid(True, alpha=0.3)
  plt.show()
  
  # Print basic statistics
  print("\nWord Count Statistics:")
  print(df['word_count'].describe())

if __name__ == "__main__":
  # Replace with your actual data path
  data_path = "cards_data.csv"
  analyze_card_descriptions(data_path)