from botasaurus.request import request, Request
from botasaurus.soupify import soupify

@request
def scrape_page(request: Request, data):
    # Send GET request
    response = request.get(data["url"])
    
    # Parse with BeautifulSoup helper
    soup = soupify(response)
    
    # Print prettified HTML
    print(soup.prettify())

# Run the task
scrape_page({"url": "https://yugipedia.com/wiki/Abyss_Actor_-_Comic_Relief"})
