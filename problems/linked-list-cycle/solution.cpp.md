## Approach

Floyd's cycle detection: use slow and fast pointers. Slow moves one step, fast moves two. If they meet, there's a cycle. If fast reaches null, there's no cycle.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
class Solution {
public:
    bool hasCycle(ListNode* head) {
        ListNode* slow = head;
        ListNode* fast = head;
        while (fast && fast->next) {
            slow = slow->next;
            fast = fast->next->next;
            if (slow == fast) return true;
        }
        return false;
    }
};
```

## Important Edge Cases

- Empty list or single node without cycle.
- Cycle at the head node.
- Very long tail before cycle begins.
