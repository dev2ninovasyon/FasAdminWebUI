import {
  resolveStandartTargets,
  StandartResolution,
} from "./standartCalismaKagitlariRegistry";

export interface DenetimDosyaNode {
  id: number;
  parentId?: number | null;
  name: string;
  bds?: string | null;
  code?: string | null;
  url?: string | null;
  reference?: string | null;
  archiveFileName?: string | null;
  children?: DenetimDosyaNode[];
}

export interface FlattenedMethodologyRow {
  id: number;
  name: string;
  bds: string;
  code: string;
  url: string;
  reference: string;
  level: number;
  rootName: string;
  parentName: string;
  hasChildren: boolean;
  resolution: StandartResolution;
}

export function normalizeTr(value?: string | null): string {
  if (!value) return "";
  return value
    .toLowerCase()
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ı/g, "i")
    .replace(/i̇/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .replace(/\s+/g, " ")
    .trim();
}

export function flattenMethodologyTree(
  nodes: DenetimDosyaNode[],
  denetimTuru: string,
  collapsedIds: Set<number>,
  searchTerm: string,
  selectedModule: string,
  onlyEditable: boolean
): FlattenedMethodologyRow[] {
  const flat: FlattenedMethodologyRow[] = [];
  const normSearch = normalizeTr(searchTerm);

  const subtreeMatches = (
    node: DenetimDosyaNode,
    parentName: string
  ): boolean => {
    const res = resolveStandartTargets(node.code, node.url, node.name, {
      parentName,
      denetimTuru,
    });
    const textHit =
      !normSearch ||
      normalizeTr(node.name).includes(normSearch) ||
      normalizeTr(node.code).includes(normSearch) ||
      normalizeTr(node.reference).includes(normSearch) ||
      normalizeTr(node.bds).includes(normSearch);
    const selfOk = textHit && (!onlyEditable || res.editable);
    if (selfOk) return true;
    return (node.children || []).some((ch) => subtreeMatches(ch, node.name));
  };

  const walk = (
    list: DenetimDosyaNode[],
    level: number,
    rootName: string,
    parentName: string
  ) => {
    for (const node of list) {
      const currentRoot = level === 0 ? node.name : rootName;
      if (selectedModule && selectedModule !== "ALL" && currentRoot !== selectedModule) {
        continue;
      }
      if (!subtreeMatches(node, parentName)) {
        continue;
      }
      const hasChildren = Boolean(node.children && node.children.length > 0);
      const resolution = resolveStandartTargets(node.code, node.url, node.name, {
        parentName,
        denetimTuru,
      });

      flat.push({
        id: node.id,
        name: node.name,
        bds: node.bds || "",
        code: node.code || "",
        url: node.url || "",
        reference: node.reference || "",
        level,
        rootName: currentRoot,
        parentName,
        hasChildren,
        resolution,
      });

      const autoExpand = Boolean(normSearch || onlyEditable);
      if (hasChildren && (autoExpand || !collapsedIds.has(node.id))) {
        walk(node.children || [], level + 1, currentRoot, node.name);
      }
    }
  };

  walk(nodes, 0, "", "");
  return flat;
}
