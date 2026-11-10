/**
 * TRAILGUARD: Binary Min-Heap Priority Queue
 *
 * Implements an efficient Priority Queue for graph algorithms (A* and Dijkstra).
 * Guarantees O(log N) insert and extract-min operations, replacing inefficient
 * repeated array sorting O(N log N).
 */

export interface PriorityQueueItem<T> {
  element: T;
  priority: number;
}

export class PriorityQueue<T> {
  private heap: PriorityQueueItem<T>[] = [];
  public operationCount: number = 0;

  get size(): number {
    return this.heap.length;
  }

  isEmpty(): boolean {
    return this.heap.length === 0;
  }

  enqueue(element: T, priority: number): void {
    this.operationCount++;
    this.heap.push({ element, priority });
    this.bubbleUp(this.heap.length - 1);
  }

  dequeue(): T | undefined {
    if (this.isEmpty()) return undefined;
    this.operationCount++;
    const minItem = this.heap[0];
    const endItem = this.heap.pop();
    if (this.heap.length > 0 && endItem !== undefined) {
      this.heap[0] = endItem;
      this.sinkDown(0);
    }
    return minItem.element;
  }

  peek(): T | undefined {
    return this.heap[0]?.element;
  }

  clear(): void {
    this.heap = [];
    this.operationCount = 0;
  }

  private bubbleUp(index: number): void {
    const item = this.heap[index];
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      const parent = this.heap[parentIndex];
      if (item.priority >= parent.priority) break;
      this.heap[index] = parent;
      index = parentIndex;
    }
    this.heap[index] = item;
  }

  private sinkDown(index: number): void {
    const length = this.heap.length;
    const item = this.heap[index];

    while (true) {
      const leftChildIndex = 2 * index + 1;
      const rightChildIndex = 2 * index + 2;
      let swapIndex: number | null = null;
      let minPriority = item.priority;

      if (leftChildIndex < length) {
        const leftChild = this.heap[leftChildIndex];
        if (leftChild.priority < minPriority) {
          swapIndex = leftChildIndex;
          minPriority = leftChild.priority;
        }
      }

      if (rightChildIndex < length) {
        const rightChild = this.heap[rightChildIndex];
        if (rightChild.priority < minPriority) {
          swapIndex = rightChildIndex;
        }
      }

      if (swapIndex === null) break;

      this.heap[index] = this.heap[swapIndex];
      index = swapIndex;
    }

    this.heap[index] = item;
  }
}
