import { NextRequest, NextResponse } from 'next/server';
import { fetchNowPlayingMovies, fetchPopularMovies } from '@/lib/tmdb';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type') || 'now_playing';
  const page = parseInt(searchParams.get('page') || '1');

  try {
    const data = type === 'popular'
      ? await fetchPopularMovies(page)
      : await fetchNowPlayingMovies(page);

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
