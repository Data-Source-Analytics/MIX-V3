/* MIX — Service Worker: офлайн-режим для PWA на GitHub Pages.
   Приложение живёт в подпапке /MIX-V3/, поэтому база вычисляется из адреса
   самого sw.js — никаких абсолютных путей от корня домена. */
'use strict';

const VERSION = 'mix-v3';
const BASE = new URL('.', self.location.href).href; // например https://…/MIX-V3/

const PRECACHE = [
  BASE + 'manifest.json',
  BASE + 'icons/icon-192.png',
  BASE + 'icons/icon-512.png',
  BASE + 'icons/icon-maskable-512.png',
  BASE + 'icons/icon-180.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;
  // Обрабатываем только запросы внутри /MIX-V3/ (приложение),
  // остальное на домене не трогаем.
  if (!url.href.startsWith(BASE)) return;

  const isImmutable = url.pathname.includes('/_next/static/');
  const isIcon = url.href.startsWith(BASE + 'icons/');

  // Неизменяемые ассеты сборки, иконки и манифест — cache-first
  if (isImmutable || isIcon || url.href === BASE + 'manifest.json') {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
            return res;
          })
      )
    );
    return;
  }

  // Навигация и всё остальное — network-first с офлайн-фолбэком
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match(BASE)))
  );
});
