## Approach

Iterate through the list, reversing each node's next pointer to point to the previous node. Track previous, current, and next pointers.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        ListNode* prev = nullptr;
        ListNode* cur = head;
        while (cur) {
            ListNode* next = cur->next;
            cur->next = prev;
            prev = cur;
            cur = next;
        }
        return prev;
    }
};
```

## Important Edge Cases

- Empty list (null head) — returns null.
- Single node — returns itself.
