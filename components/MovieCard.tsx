'use client';

import { useState } from 'react';
import Image from 'next/image';
import { getMoviePosterUrl } from '@/lib/tmdb';
import { Movie } from '@/lib/types';

interface MovieCardProps {
  movie: Movie;
  selected: boolean;
  onToggle: (movie: Movie) => void;
}

export default function MovieCard({ movie, selected, onToggle }: MovieCardProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <button
      onClick={() => onToggle(movie)}
      className={`relative rounded-2xl overflow-hidden transition-all duration-200 w-full ${
        selected
          ? 'ring-2 ring-cinematic-accent ring-offset-2 ring-offset-cinematic-bg scale-[0.97]'
          : 'opacity-90 hover:opacity-100 active:scale-[0.97]'
      }`}
    >
      <div className="aspect-[2/3] bg-cinematic-card relative">
        {movie.poster_path && !imgError ? (
          <img
            src={getMoviePosterUrl(movie.poster_path)}
            alt={movie.title}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-cinematic-card to-cinematic-cardHover px-2">
            <span className="text-3xl mb-2">🎬</span>
            <span className="text-cinematic-textSecondary text-xs text-center leading-tight">
              {movie.title}
            </span>
          </div>
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

        {/* Selected checkmark */}
        {selected && (
          <div className="absolute top-2 right-2 w-7 h-7 bg-cinematic-accent rounded-full flex items-center justify-center text-black font-bold text-sm shadow-lg">
            ✓
          </div>
        )}

        {/* Rating badge */}
        {movie.vote_average > 0 && (
          <div className="absolute top-2 left-2 flex items-center gap-1 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded-full">
            <span className="text-yellow-400 text-xs">★</span>
            <span className="text-white text-xs">{movie.vote_average.toFixed(1)}</span>
          </div>
        )}

        {/* Movie title */}
        <div className="absolute bottom-0 left-0 right-0 p-3">
          <h3 className="text-white text-xs font-semibold leading-tight line-clamp-2">
            {movie.title}
          </h3>
          {movie.release_date && (
            <p className="text-gray-400 text-xs mt-0.5">
              {new Date(movie.release_date).getFullYear()}
            </p>
          )}
        </div>
      </div>
    </button>
  );
}
