'use client';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
  fullScreen?: boolean;
}

export default function LoadingSpinner({ size = 'md', text, fullScreen }: LoadingSpinnerProps) {
  const sizeClass = size === 'sm' ? 'w-4 h-4 border-2' : size === 'lg' ? 'w-10 h-10 border-4' : 'w-6 h-6 border-2';

  const spinner = (
    <div className={`flex flex-col items-center gap-3`}>
      <div className={`${sizeClass} border-cinematic-accent border-t-transparent rounded-full animate-spin`} />
      {text && <p className="text-cinematic-muted text-sm">{text}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen bg-cinematic-bg flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-4">🎬</div>
          {spinner}
        </div>
      </div>
    );
  }

  return spinner;
}
