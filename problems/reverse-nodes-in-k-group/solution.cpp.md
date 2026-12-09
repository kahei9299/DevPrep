## Approach

Process the list in groups of k. For each group, check if k nodes remain. If so, reverse those k nodes in-place. Link the reversed group back to the previous group's tail. If fewer than k nodes remain, leave them as-is.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
class Solution {
public:
    ListNode* reverseKGroup(ListNode* head, int k) {
        ListNode dummy(0, head);
        ListNode* groupPrev = &dummy;
        while (true) {
            ListNode* kth = groupPrev;
            for (int i = 0; i < k; i++) {
                kth = kth->next;
                if (!kth) return dummy.next;
            }
            ListNode* groupNext = kth->next;
            // Reverse k nodes
            ListNode* prev = groupNext;
            ListNode* cur = groupPrev->next;
            for (int i = 0; i < k; i++) {
                ListNode* next = cur->next;
                cur->next = prev;
                prev = cur;
                cur = next;
            }
            ListNode* tmp = groupPrev->next;
            groupPrev->next = prev;
            groupPrev = tmp;
        }
    }
};
```

## Important Edge Cases

- Fewer than k nodes total — no reversal.
- k = 1 — list unchanged.
- k equals list length — full reversal.
