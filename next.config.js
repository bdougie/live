/** @type {import('next').NextConfig} */
module.exports = {
  poweredByHeader: false,
  async rewrites() {
    return [{ source: '/feed.:format(rss|atom|json)', destination: '/feed/:format' }];
  },
};
