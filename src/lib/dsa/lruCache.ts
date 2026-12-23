interface CacheNode<K, V> {
  key: K;
  value: V;
  prev: CacheNode<K, V> | null;
  next: CacheNode<K, V> | null;
}

export class LRUCache<K, V> {
  private readonly capacity: number;
  private readonly map: Map<K, CacheNode<K, V>>;
  private readonly head: CacheNode<K, V>;
  private readonly tail: CacheNode<K, V>;

  constructor(capacity = 50) {
    this.capacity = Math.max(1, capacity);
    this.map = new Map();
    this.head = { key: null as K, value: null as V, prev: null, next: null };
    this.tail = { key: null as K, value: null as V, prev: null, next: null };
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  get(key: K): V | undefined {
    const node = this.map.get(key);
    if (!node) return undefined;
    this.moveToFront(node);
    return node.value;
  }

  set(key: K, value: V): void {
    const existing = this.map.get(key);
    if (existing) {
      existing.value = value;
      this.moveToFront(existing);
      return;
    }

    const node: CacheNode<K, V> = { key, value, prev: null, next: null };
    this.map.set(key, node);
    this.insertAfterHead(node);

    if (this.map.size > this.capacity) {
      const lru = this.tail.prev;
      if (lru && lru !== this.head) {
        this.removeNode(lru);
        this.map.delete(lru.key);
      }
    }
  }

  has(key: K): boolean {
    return this.map.has(key);
  }

  size(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  private insertAfterHead(node: CacheNode<K, V>): void {
    const first = this.head.next!;
    node.prev = this.head;
    node.next = first;
    this.head.next = node;
    first.prev = node;
  }

  private removeNode(node: CacheNode<K, V>): void {
    const prev = node.prev!;
    const next = node.next!;
    prev.next = next;
    next.prev = prev;
  }

  private moveToFront(node: CacheNode<K, V>): void {
    this.removeNode(node);
    this.insertAfterHead(node);
  }
}
