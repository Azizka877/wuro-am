// frontend/lib/urls-securisees.ts
const DOMAINES_VIDEO = ["youtube.com", "youtu.be"];
const DOMAINES_VISITE = ["matterport.com", "youtube.com", "youtu.be"];

function hostnameAutorise(url: string, domaines: string[]): boolean {
  try {
    const { protocol, hostname } = new URL(url);
    if (protocol !== "https:") return false;
    return domaines.some((d) => hostname === d || hostname.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

export const urlVideoValide = (u: string) => !u || hostnameAutorise(u, DOMAINES_VIDEO);
export const urlVisiteValide = (u: string) => !u || hostnameAutorise(u, DOMAINES_VISITE);