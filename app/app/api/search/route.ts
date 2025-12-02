import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q')
  const page = parseInt(searchParams.get('page') || '1')
  const rows = parseInt(searchParams.get('rows') || '10')
  const startOverride = searchParams.get('start')

  if (!query) {
    return NextResponse.json(
      { error: 'Query parameter "q" is required.' },
      { status: 400 }
    )
  }

  try {
    const start = startOverride !== null ? Math.max(parseInt(startOverride, 10) || 0, 0) : (page - 1) * rows
    
    const solrUrl = `http://localhost:8983/solr/cards/select?q=${encodeURIComponent(
      query
    )}&q.op=AND&defType=edismax&wt=json&qf=type^10 name^10 desc^8 archetype^5&pf=desc^10 name^5&ps=5&bf=recip(ms(NOW,tcg_date),3.16e-11,1,1)&boost=if(termfreq(desc,"cannot"),0.1,if(termfreq(desc,"neither"),0.1,if(termfreq(desc,"negate"),0.8,1)))&start=${start}&rows=${rows}`

    const response = await fetch(solrUrl)

    if (!response.ok) {
      throw new Error(`Solr responded with status ${response.status}`)
    }

    const data = await response.json()
    return NextResponse.json(data)
    
  } catch (error) {
    console.error('Solr search error:', error)
    return NextResponse.json(
      {
        error: 'Failed to contact the search server. Ensure Solr is running on localhost:8983.'
      },
      { status: 500 }
    )
  }
}