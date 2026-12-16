import type { NextConfig } from "next";

/*
 * Статический экспорт для GitHub Pages.
 *  - output: "export" — сборка пишет готовые HTML/JS/CSS в папку out/ (сервер не нужен);
 *  - basePath — ОБЯЗАН совпадать с именем репозитория:
 *    сайт живёт по адресу data-source-analytics.github.io/MIX-V3/;
 *  - trailingSlash — ссылки вида /MIX-V3/ вместо /MIX-V3 (важно для Pages);
 *  - images.unoptimized — Pages не умеет серверную оптимизацию картинок.
 */
const nextConfig: NextConfig = {
  output: "export",
  basePath: "/MIX-V3",
  trailingSlash: true,
  images: { unoptimized: true },
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
