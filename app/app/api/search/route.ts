import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q')

  if (!query) {
    return NextResponse.json(
      { error: 'Query parameter "q" is required.' },
      { status: 400 }
    )
  }

  try {
    const solrUrl = `http://localhost:8983/solr/cards/select?q=${encodeURIComponent(
      query
    )}&q.op=AND&defType=edismax&wt=json`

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
        error:
          'Failed to contact the search server. Ensure Solr is running on localhost:8983.'
      },
      { status: 500 }
    )
  }
}
