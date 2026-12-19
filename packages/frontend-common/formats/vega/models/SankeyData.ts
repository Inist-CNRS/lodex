type PathNode = {
    id: (string | number)[];
    parent: (string | number)[] | null;
    level: number;
    label: string | number;
    value: number;
    documentCount: number | null;
};

type Limits = {
    maxLevels?: number;
    minOccurrences?: number;
    maxNodes?: number;
};

// Rank only nodes whose ancestors remain visible. A folded branch continues
// under the same synthetic parent so that each original level keeps its total.
export const groupSankeyPaths = (
    rows: PathNode[],
    { maxLevels = 0, minOccurrences = 1, maxNodes = 0 }: Limits,
    other: string,
) => {
    const levels = new Map<number, PathNode[]>();
    const labels = new Set<string>();
    for (const row of rows) {
        if (maxLevels > 0 && row.level >= maxLevels) continue;
        if (!levels.has(row.level)) levels.set(row.level, []);
        levels.get(row.level)?.push(row);
        labels.add(String(row.label));
    }
    let otherLabel = other;
    for (let suffix = 2; labels.has(otherLabel); suffix++)
        otherLabel = other + ' (' + suffix + ')';
    const result: PathNode[] = [];
    const folded = new Map<string, PathNode>();
    for (const level of [...levels.keys()].sort((a, b) => a - b)) {
        const current = levels.get(level) ?? [];
        const parentOf = (row: PathNode) =>
            folded.get(JSON.stringify(row.parent));
        const candidates = current.filter(
            (row) => row.value >= minOccurrences && !parentOf(row),
        );
        const keep = new Set(
            maxNodes > 0
                ? candidates
                      .sort((a, b) => b.value - a.value)
                      .slice(0, maxNodes)
                : candidates,
        );
        const groups = new Map<string, PathNode>();
        for (const row of current) {
            if (keep.has(row)) {
                result.push(row);
                continue;
            }
            const parent = parentOf(row)?.id ?? row.parent;
            const key = JSON.stringify(parent);
            let group = groups.get(key);
            if (group) {
                group.value += row.value;
                // Siblings may share documents. The routine returns no document IDs.
                group.documentCount = null;
            } else {
                group = {
                    id: [...(parent ?? []), otherLabel],
                    parent,
                    level,
                    label: otherLabel,
                    value: row.value,
                    documentCount: row.documentCount,
                };
                groups.set(key, group);
                result.push(group);
            }
            folded.set(JSON.stringify(row.id), group);
        }
    }
    return result;
};
