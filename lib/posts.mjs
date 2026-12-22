export const repository = 'bdougie/live';
export const github = 'https://github.com/' + repository;
export const site = 'https://bdougie.live';

export function isPublished(issue) {
  return (
    !issue.pull_request &&
    issue.labels.some((label) => label.name.toLowerCase() === 'publish')
  );
}

export function postPath(issue) {
  const slug = issue.title
    .toLowerCase()
    .replace(/&/g, '-and-')
    .replace(/\s+/g, '-')
    .replace(/[^\w-]/g, '')
    .replace(/-+/g, '-');
  return '/post/' + issue.number + (slug ? '/' + slug : '');
}

export function excerpt(issue) {
  const text = (issue.body || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/[#*_\x60>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= 165) return text;
  const start = text.slice(0, 165);
  return start.slice(0, start.lastIndexOf(' ') > 0 ? start.lastIndexOf(' ') : 165) + '…';
}

// All routes share the same public list. A guessed post URL cannot fetch a draft.
export async function getPosts() {
  const posts = [];
  for (let page = 1; ; page++) {
    const url = new URL('https://api.github.com/repos/' + repository + '/issues');
    url.search = new URLSearchParams({
      state: 'all',
      labels: 'publish',
      sort: 'created',
      direction: 'desc',
      per_page: 100,
      page,
    });
    const response = await fetch(url, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'bdougie.live' },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('GitHub Issues returned ' + response.status);
    const issues = await response.json();
    posts.push(...issues.filter(isPublished));
    if (!response.headers.get('link')?.includes('rel="next"')) return posts;
  }
}
