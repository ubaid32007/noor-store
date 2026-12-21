'use client';
import { useEffect, useState } from 'react';
import { Moon, Sun } from './Icons';

export default function ThemeToggle() {
  const [theme, setTheme] = useState(null);
  useEffect(() => { setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'); }, []);
  const flip = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    const root = document.documentElement;
    root.classList.add('theme-fade');
    root.dataset.theme = next; setTheme(next);
    try { localStorage.setItem('noor-theme', next); } catch { /* storage blocked */ }
    setTimeout(() => root.classList.remove('theme-fade'), 400);
  };
  const light = theme === 'light';
  return (
    <button onClick={flip} className="grid h-11 w-11 place-items-center rounded-full hover:text-gold" aria-label={theme ? `Switch to ${light ? 'dark' : 'light'} mode` : 'Switch colour theme'} aria-pressed={light} title={light ? 'Dark mode' : 'Light mode'}>
      {light ? <Moon /> : <Sun />}
    </button>
  );
}
