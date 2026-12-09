## Approach

Navigate to the node just before position `left`. Then reverse the sublist from `left` to `right` by repeatedly moving the next node to the front of the reversed section. A dummy head handles the case when `left` is 1.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
class Solution {
public:
    ListNode* reverseBetween(ListNode* head, int left, int right) {
        ListNode dummy(0, head);
        ListNode* prev = &dummy;
        for (int i = 1; i < left; i++) prev = prev->next;
        ListNode* cur = prev->next;
        for (int i = 0; i < right - left; i++) {
            ListNode* next = cur->next;
            cur->next = next->next;
            next->next = prev->next;
            prev->next = next;
        }
        return dummy.next;
    }
};
```

## Important Edge Cases

- left == right — no reversal needed.
- left == 1 — head changes.
- Entire list reversed (left=1, right=n).
