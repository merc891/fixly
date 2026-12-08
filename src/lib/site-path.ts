const base = import.meta.env.BASE_URL

export function sitePath(path: `/${string}`) {
  return base + path.slice(1)
}

export function pagePathname(pathname: string) {
  return pathname.startsWith(base) ? pathname.slice(base.length - 1) : pathname
}
