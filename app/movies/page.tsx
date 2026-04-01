'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { auth } from '@/lib/firebase';
import { updateUserProfile, getUserProfile } from '@/lib/firestore';
import { fetchNowPlayingMovies, fetchPopularMovies, getMoviePosterUrl } from '@/lib/tmdb';
import { useAuth } from '@/hooks/useAuth';
import { Movie } from '@/lib/types';
import toast from 'react-hot-toast';

export default function MoviesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [movies, setMovies] = useState<Movie[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedTitles, setSelectedTitles] = useState<{ [id: string]: string }>({});
  const [loadingMovies, setLoadingMovies] = useState(true);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    loadMovies(1);
  }, []);

  const loadMovies = async (p: number) => {
    setLoadingMovies(true);
    try {
      const [nowPlaying, popular] = await Promise.all([
        fetchNowPlayingMovies(p),
        p === 1 ? fetchPopularMovies(1) : Promise.resolve({ results: [], total_pages: 1 }),
      ]);

      const combined = [...nowPlaying.results];
      if (p === 1) {
        // Add popular movies not already in now playing
        popular.results.forEach(m => {
          if (!combined.find(c => c.id === m.id)) combined.push(m);
        });
      }

      setMovies(prev => p === 1 ? combined : [...prev, ...nowPlaying.results]);
      setTotalPages(nowPlaying.total_pages);
      setPage(p);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load movies');
    } finally {
      setLoadingMovies(false);
    }
  };

  const toggleMovie = (movie: Movie) => {
    const id = movie.id.toString();
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        setSelectedTitles(t => { const n = { ...t }; delete n[id]; return n; });
      } else {
        next.add(id);
        setSelectedTitles(t => ({ ...t, [id]: movie.title }));
      }
      return next;
    });
  };

  const handleSave = async () => {
    if (selectedIds.size === 0) {
      toast.error('Please select at least one movie!');
      return;
    }
    if (!user) return;
    setSaving(true);
    try {
      await updateUserProfile(user.uid, {
        selectedMovies: Array.from(selectedIds),
        selectedMovieTitles: selectedTitles,
      });
      toast.success(`${selectedIds.size} movies saved! Let's find your match 🎬`);
      router.replace('/feed');
    } catch (err) {
      toast.error('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const getRatingStars = (rating: number) => {
    const stars = Math.round(rating / 2);
    return Array.from({ length: 5 }, (_, i) => i < stars ? '⭐' : '☆').join('');
  };

  return (
    <div className="min-h-screen bg-cinematic-bg pb-32">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-cinematic-bg/95 backdrop-blur-md border-b border-cinematic-border px-4 py-4">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h1 className="text-xl font-bold text-cinematic-text">🎬 Pick Movies</h1>
            <p className="text-cinematic-textSecondary text-xs">Select movies you want to watch</p>
          </div>
          <div className="flex items-center gap-2">
            {selectedIds.size > 0 && (
              <span className="bg-cinematic-accent text-black text-xs font-bold px-3 py-1 rounded-full">
                {selectedIds.size} selected
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Movies Grid */}
      {loadingMovies && movies.length === 0 ? (
        <div className="grid grid-cols-2 gap-3 px-4 pt-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] rounded-2xl shimmer" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 px-4 pt-4">
          {movies.map((movie) => {
            const id = movie.id.toString();
            const isSelected = selectedIds.has(id);
            return (
              <button
                key={movie.id}
                onClick={() => toggleMovie(movie)}
                className={`relative rounded-2xl overflow-hidden transition-all duration-200 ${
                  isSelected ? 'movie-card-selected scale-[0.97]' : 'opacity-90 hover:opacity-100'
                }`}
              >
                {/* Poster */}
                <div className="aspect-[2/3] bg-cinematic-card relative">
                  {movie.poster_path ? (
                    <img
                      src={getMoviePosterUrl(movie.poster_path)}
                      alt={movie.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-cinematic-card">
                      <span className="text-4xl mb-2">🎬</span>
                      <span className="text-cinematic-textSecondary text-xs text-center px-2">{movie.title}</span>
                    </div>
                  )}

                  {/* Gradient overlay */}
                  <div className="absolute inset-0 gradient-bottom" />

                  {/* Selected checkmark */}
                  {isSelected && (
                    <div className="absolute top-2 right-2 w-8 h-8 bg-cinematic-accent rounded-full flex items-center justify-center text-black font-bold text-sm animate-bounce-in">
                      ✓
                    </div>
                  )}

                  {/* Movie info */}
                  <div className="absolute bottom-0 left-0 right-0 p-3">
                    <h3 className="text-white text-sm font-semibold leading-tight line-clamp-2">
                      {movie.title}
                    </h3>
                    <div className="flex items-center gap-1 mt-1">
                      <span className="text-yellow-400 text-xs">★</span>
                      <span className="text-gray-300 text-xs">{movie.vote_average.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Load more */}
      {page < totalPages && !loadingMovies && (
        <div className="px-4 mt-4">
          <button
            onClick={() => loadMovies(page + 1)}
            className="btn-secondary"
          >
            Load More Movies
          </button>
        </div>
      )}

      {/* CTA Footer */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md px-4 py-4 bg-cinematic-bg/95 backdrop-blur-md border-t border-cinematic-border safe-bottom">
        <button
          onClick={handleSave}
          disabled={saving || selectedIds.size === 0}
          className="btn-primary"
        >
          {saving ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              Saving...
            </span>
          ) : selectedIds.size > 0 ? (
            `Find Movie Mates (${selectedIds.size} movies) →`
          ) : (
            'Select at least 1 movie to continue'
          )}
        </button>
      </div>
    </div>
  );
}
