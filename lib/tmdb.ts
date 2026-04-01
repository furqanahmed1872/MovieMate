import { Movie, TMDBResponse } from './types';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

export function getMoviePosterUrl(posterPath: string | null, size: 'w185' | 'w342' | 'w500' | 'original' = 'w342'): string {
  if (!posterPath) return '/placeholder-movie.svg';
  return `${TMDB_IMAGE_BASE}/${size}${posterPath}`;
}

export function getMovieBackdropUrl(backdropPath: string | null, size: 'w300' | 'w780' | 'w1280' | 'original' = 'w780'): string {
  if (!backdropPath) return '/placeholder-backdrop.svg';
  return `${TMDB_IMAGE_BASE}/${size}${backdropPath}`;
}

export async function fetchNowPlayingMovies(page = 1): Promise<TMDBResponse> {
  const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  
  // If no API key, return mock data for development
  if (!apiKey || apiKey === 'your_tmdb_api_key') {
    return getMockMovies();
  }

  const res = await fetch(
    `${TMDB_BASE_URL}/movie/now_playing?api_key=${apiKey}&region=IN&language=en-US&page=${page}`,
    { next: { revalidate: 3600 } }
  );

  if (!res.ok) {
    console.error('TMDB API error:', res.status);
    return getMockMovies();
  }

  return res.json();
}

export async function fetchPopularMovies(page = 1): Promise<TMDBResponse> {
  const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  if (!apiKey || apiKey === 'your_tmdb_api_key') {
    return getMockMovies();
  }

  const res = await fetch(
    `${TMDB_BASE_URL}/movie/popular?api_key=${apiKey}&region=IN&language=en-US&page=${page}`,
    { next: { revalidate: 3600 } }
  );

  if (!res.ok) return getMockMovies();
  return res.json();
}

function getMockMovies(): TMDBResponse {
  const mockMovies: Movie[] = [
    { id: 1, title: 'Pathaan', poster_path: null, backdrop_path: null, release_date: '2024-01-25', overview: 'A spy thriller action film.', vote_average: 7.5, genre_ids: [28, 12] },
    { id: 2, title: 'Animal', poster_path: null, backdrop_path: null, release_date: '2024-12-01', overview: 'A drama-action film.', vote_average: 8.0, genre_ids: [18, 28] },
    { id: 3, title: 'Jawan', poster_path: null, backdrop_path: null, release_date: '2024-09-07', overview: 'An action thriller film.', vote_average: 8.2, genre_ids: [28] },
    { id: 4, title: 'Dunki', poster_path: null, backdrop_path: null, release_date: '2024-12-22', overview: 'A comedy-drama film.', vote_average: 7.0, genre_ids: [35, 18] },
    { id: 5, title: 'Fighter', poster_path: null, backdrop_path: null, release_date: '2024-01-25', overview: 'An aerial action film.', vote_average: 7.8, genre_ids: [28, 12] },
    { id: 6, title: 'Stree 2', poster_path: null, backdrop_path: null, release_date: '2024-08-15', overview: 'A horror-comedy sequel.', vote_average: 8.5, genre_ids: [27, 35] },
    { id: 7, title: 'Kalki 2898 AD', poster_path: null, backdrop_path: null, release_date: '2024-06-27', overview: 'A sci-fi epic film.', vote_average: 7.9, genre_ids: [878, 28] },
    { id: 8, title: 'Pushpa 2', poster_path: null, backdrop_path: null, release_date: '2024-12-05', overview: 'An action-drama sequel.', vote_average: 8.1, genre_ids: [28, 18] },
    { id: 9, title: 'Devara', poster_path: null, backdrop_path: null, release_date: '2024-09-27', overview: 'A period action film.', vote_average: 7.3, genre_ids: [28, 12] },
    { id: 10, title: 'Singham Again', poster_path: null, backdrop_path: null, release_date: '2024-11-01', overview: 'A cop action film.', vote_average: 7.6, genre_ids: [28, 80] },
    { id: 11, title: 'The Sabarmati Report', poster_path: null, backdrop_path: null, release_date: '2024-11-15', overview: 'A political drama.', vote_average: 7.4, genre_ids: [18] },
    { id: 12, title: 'Bhool Bhulaiyaa 3', poster_path: null, backdrop_path: null, release_date: '2024-11-01', overview: 'A horror comedy film.', vote_average: 7.2, genre_ids: [27, 35] },
  ];
  return { page: 1, results: mockMovies, total_pages: 1, total_results: mockMovies.length };
}
