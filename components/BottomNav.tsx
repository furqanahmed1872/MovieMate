'use client';

import { useRouter, usePathname } from 'next/navigation';

interface BottomNavProps {
  active: 'feed' | 'matches' | 'chat' | 'profile';
}

const navItems = [
  { id: 'feed', href: '/feed', icon: '🎬', label: 'Discover' },
  { id: 'matches', href: '/matches', icon: '❤️', label: 'Matches' },
  { id: 'profile', href: '/profile', icon: '👤', label: 'Profile' },
];

export default function BottomNav({ active }: BottomNavProps) {
  const router = useRouter();

  return (
    <nav className="bottom-nav">
      <div className="flex items-center justify-around px-2 py-2">
        {navItems.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => router.push(item.href)}
              className={`flex flex-col items-center gap-1 flex-1 py-2 px-3 rounded-xl transition-all duration-200 ${
                isActive
                  ? 'text-cinematic-accent'
                  : 'text-cinematic-muted hover:text-cinematic-textSecondary'
              }`}
            >
              <span className={`text-2xl ${isActive ? 'scale-110' : ''} transition-transform`}>
                {item.icon}
              </span>
              <span className={`text-xs font-medium ${isActive ? 'text-cinematic-accent' : ''}`}>
                {item.label}
              </span>
              {isActive && (
                <div className="w-1 h-1 bg-cinematic-accent rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
