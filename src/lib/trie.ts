class TrieNode {
  children: Map<string, TrieNode> = new Map();
  itemIds: Set<string> = new Set();
}

export class ArtifactTrie {
  private readonly root = new TrieNode();

  insert(text: string, itemId: string): void {
    const tokens = text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 0);

    for (const token of tokens) {
      let node = this.root;
      for (const ch of token) {
        let next = node.children.get(ch);
        if (!next) {
          next = new TrieNode();
          node.children.set(ch, next);
        }
        node = next;
        node.itemIds.add(itemId);
      }
    }
  }

  searchPrefix(query: string): Set<string> | null {
    const tokens = query
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 0);

    if (tokens.length === 0) return null;

    let intersection: Set<string> | null = null;

    for (const token of tokens) {
      let node: TrieNode | undefined = this.root;
      for (const ch of token) {
        node = node.children.get(ch);
        if (!node) return new Set();
      }

      if (intersection === null) {
        intersection = new Set(node.itemIds);
      } else {
        const nextSet = new Set<string>();
        for (const id of intersection) {
          if (node.itemIds.has(id)) nextSet.add(id);
        }
        intersection = nextSet;
      }
    }

    return intersection ?? new Set();
  }
}
