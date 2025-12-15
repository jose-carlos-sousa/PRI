import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q')
  const page = parseInt(searchParams.get('page') || '1')
  const rows = parseInt(searchParams.get('rows') || '10')
  const startOverride = searchParams.get('start')
  const engine = (searchParams.get('engine') || 'lexical').toLowerCase()

  const validEngines = new Set(['lexical', 'semantic', 'hybrid'])
  const resolvedEngine = validEngines.has(engine) ? (engine as 'lexical' | 'semantic' | 'hybrid') : 'lexical'
  const collection = resolvedEngine === 'semantic' ? 'cards-semantic' : 'cards-lexical'
  const isAutocomplete = query?.trim().startsWith('name_autocomplete:') ?? false

  const passthroughParams = Array.from(searchParams.entries()).filter(([key]) => {
    const lowered = key.toLowerCase()
    return lowered !== 'q' && lowered !== 'page' && lowered !== 'rows' && lowered !== 'start' && lowered !== 'engine'
  })

  if (!query) {
    return NextResponse.json(
      { error: 'Query parameter "q" is required.' },
      { status: 400 }
    )
  }

  try {
    const start = startOverride !== null ? Math.max(parseInt(startOverride, 10) || 0, 0) : (page - 1) * rows
    const allowHybrid = resolvedEngine === 'hybrid' && !isAutocomplete

    if (allowHybrid) {
      const hybridUrl = `http://127.0.0.1:8000/hybrid?query=${encodeURIComponent(query)}&start=${start}&rows=${rows}`
      const response = await fetch(hybridUrl, { cache: 'no-store' })

      if (!response.ok) {
        throw new Error(`Hybrid API responded with status ${response.status}`)
      }

      const data = await response.json()
      const docs = Array.isArray(data?.docs) ? data.docs : []
      const total = typeof data?.total === 'number' ? data.total : docs.length
      return NextResponse.json({
        response: {
          numFound: total,
          start,
          docs
        }
      })
    }

    const solrParams = new URLSearchParams()
    solrParams.set('q', query)
    solrParams.set('wt', 'json')
    solrParams.set('start', String(start))
    solrParams.set('rows', String(rows))

    if (!isAutocomplete) {
      solrParams.set('q.op', 'AND')
      solrParams.set('defType', 'edismax')
      solrParams.set('qf', 'type^10 name^5 desc^8 archetype^5')
      solrParams.set('pf', 'desc^10 name^5')
      solrParams.set('ps', '5')
      solrParams.set('bf', 'recip(ms(NOW,tcg_date),3.16e-11,1,1)')
      solrParams.set('boost', 'if(termfreq(desc,"cannot"),0.1,if(termfreq(desc,"neither"),0.1,if(termfreq(desc,"negate"),0.8,1)))')
    }

    for (const [key, value] of passthroughParams) {
      solrParams.set(key, value)
    }

    const solrUrl = `http://localhost:8983/solr/${collection}/select?${solrParams.toString()}`

    const response = await fetch(solrUrl, { cache: 'no-store' })

    if (!response.ok) {
      throw new Error(`Solr responded with status ${response.status}`)
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error('Search error:', error)
    return NextResponse.json(
      {
        error: resolvedEngine === 'hybrid'
          ? 'Failed to contact the hybrid API at 127.0.0.1:8000. Ensure it is running.'
          : `Failed to contact the search server for ${collection}. Ensure Solr is running on localhost:8983 and the core exists.`
      },
      { status: 500 }
    )
  }
}