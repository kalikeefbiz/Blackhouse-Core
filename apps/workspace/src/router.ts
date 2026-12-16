// Hash routes: #/studio, #/studio/projects/<id>, #/knowledge?q=<query>, #/<destination>.
export interface Route {
  path: string;
  destination: string;
  params: Record<string, string>;
  query: URLSearchParams;
}

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#/, "") || "/studio";
  const [pathPart = "/studio", queryPart = ""] = raw.split("?");
  const path = pathPart.startsWith("/") ? pathPart : `/${pathPart}`;
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  const params: Record<string, string> = {};
  if (parts[0] === "studio" && parts[1] === "projects" && parts[2]) params.project = parts[2];
  return { path, destination: parts[0] ?? "studio", params, query: new URLSearchParams(queryPart) };
}

export const href = {
  project: (id: string) => `#/studio/projects/${encodeURIComponent(id)}`,
  knowledge: (q: string) => `#/knowledge${q ? `?q=${encodeURIComponent(q)}` : ""}`,
};
