export interface OLSearchDoc {
  key: string;
  title: string;
  author_name?: string[];
  cover_i?: number;
  first_publish_year?: number;
  subject?: string[];
  isbn?: string[];
  description?: string | { value: string };
  number_of_pages_median?: number;
  ratings_average?: number;
  ratings_count?: number;
}

export interface OLBook {
  olid: string;
  title: string;
  author: string;
  coverImage: string | null;
  publicationYear: number | null;
  genres: string[];
  tags: string[];
  isbn: string | null;
  description: string | null;
  averageRating: number | null;
  reviewCount: number;
  trendingScore: number;
  source: "openlibrary";
}

const OL_SEARCH = "https://openlibrary.org/search.json";
const OL_COVER  = "https://covers.openlibrary.org/b";

function coverUrl(coverId?: number, isbn?: string): string | null {
  if (coverId) return `${OL_COVER}/id/${coverId}-L.jpg`;
  if (isbn)    return `${OL_COVER}/isbn/${isbn}-L.jpg`;
  return null;
}

function mapDoc(doc: OLSearchDoc): OLBook {
  const olid = doc.key.replace("/works/", "");
  const isbn = doc.isbn?.[0] ?? null;
  const rawSubjects = doc.subject ?? [];

  const GENRE_KEYWORDS = [
    "fiction","novel","mystery","thriller","romance","fantasy","science fiction",
    "historical","biography","memoir","horror","adventure","literary","poetry",
    "self-help","children","young adult","graphic novel","comics","philosophy",
    "religion","politics","history","travel","humor","cookbooks","art",
  ];
  const genres = rawSubjects
    .filter(s => GENRE_KEYWORDS.some(k => s.toLowerCase().includes(k)))
    .slice(0, 4)
    .map(s => s.charAt(0).toUpperCase() + s.slice(1));

  const tags = rawSubjects
    .filter(s => !GENRE_KEYWORDS.some(k => s.toLowerCase().includes(k)))
    .slice(0, 6)
    .map(s => s.toLowerCase());

  let description: string | null = null;
  if (doc.description) {
    description = typeof doc.description === "string"
      ? doc.description
      : doc.description.value;
  }

  return {
    olid,
    title: doc.title,
    author: doc.author_name?.[0] ?? "Unknown Author",
    coverImage: coverUrl(doc.cover_i, isbn),
    publicationYear: doc.first_publish_year ?? null,
    genres: genres.length > 0 ? genres : ["Fiction"],
    tags,
    isbn,
    description,
    averageRating: doc.ratings_average ? Number(doc.ratings_average.toFixed(1)) : null,
    reviewCount: doc.ratings_count ?? 0,
    trendingScore: 0,
    source: "openlibrary",
  };
}

export async function searchOpenLibrary(query: string, limit = 20): Promise<OLBook[]> {
  const url = new URL(OL_SEARCH);
  url.searchParams.set("q", query);
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("fields", [
    "key","title","author_name","cover_i","first_publish_year",
    "subject","isbn","description","ratings_average","ratings_count",
  ].join(","));

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(6000),
    headers: { "User-Agent": "BookDiscovery/1.0 (contact@bookdiscovery.app)" },
  });
  if (!res.ok) throw new Error(`Open Library error: ${res.status}`);

  const json = await res.json() as { docs: OLSearchDoc[] };
  return (json.docs ?? []).map(mapDoc);
}

export async function fetchOLWorkDetail(olid: string): Promise<Partial<OLBook>> {
  const url = `https://openlibrary.org/works/${olid}.json`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(5000),
    headers: { "User-Agent": "BookDiscovery/1.0" },
  });
  if (!res.ok) return {};
  const data = await res.json();
  let description: string | null = null;
  if (data.description) {
    description = typeof data.description === "string"
      ? data.description
      : data.description?.value ?? null;
  }
  return { description };
}
