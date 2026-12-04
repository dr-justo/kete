export type Source = { key: string; author: string; title: string; detail?: string; url?: string };

/** Everything the site states about Bao comes from one of these. */
export const SOURCES = [
  {
    key: "voogt1995",
    author: "Alexander J. de Voogt",
    title: "Limits of the Mind: Towards a Characterisation of Bao Mastership",
    detail:
      "doctoral thesis, Research School CNWS, Leiden, 1995. Out of print: used here through the two accounts of its rules that follow",
  },
  {
    key: "donkers",
    author: "H. H. L. M. Donkers",
    title: "Zanzibar Bao Rules for the Computer",
    detail: "Universiteit Maastricht, 5 September 2001, with the record of the 1994 game. Archived copy",
    url: "https://web.archive.org/web/20110724171751/http://www.fdg.unimaas.nl/educ/donkers/games/Bao/rules.html",
  },
  {
    key: "nierse",
    author: "Rob Nierse",
    title: "Bao",
    detail: "The Game Cabinet: rules, worked diagrams and the glossary from de Voogt's thesis",
    url: "http://www.gamecabinet.com/rules/Bao.html",
  },
  {
    key: "voogt2003",
    author: "Alexander J. de Voogt",
    title: "Muyaka's poetry in the history of Bao",
    detail: "Bulletin of the School of Oriental and African Studies 66 (1), 2003, pages 61 to 65",
    url: "https://doi.org/10.1017/S0041977X03000053",
  },
  {
    key: "wikipedia",
    author: "Wikipedia contributors",
    title: "Bao (game)",
    detail: "Wikipedia, read in December 2026",
    url: "https://en.wikipedia.org/wiki/Bao_(game)",
  },
] as const satisfies readonly Source[];

export type SourceKey = (typeof SOURCES)[number]["key"];

export function sourceNumber(key: SourceKey): number {
  return SOURCES.findIndex((source) => source.key === key) + 1;
}
