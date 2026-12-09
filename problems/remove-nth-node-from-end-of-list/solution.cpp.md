## Approach

Use two pointers with a gap of n. Advance the fast pointer n steps ahead, then move both until fast reaches the end. The slow pointer's next node is the one to remove. A dummy head simplifies removing the first node.

## Complexity Analysis

- **Time Complexity:** O(L) where L is the list length.
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
class Solution {
public:
    ListNode* removeNthFromEnd(ListNode* head, int n) {
        ListNode dummy(0, head);
        ListNode* slow = &dummy;
        ListNode* fast = &dummy;
        for (int i = 0; i <= n; i++) fast = fast->next;
        while (fast) {
            slow = slow->next;
            fast = fast->next;
        }
        ListNode* toDelete = slow->next;
        slow->next = toDelete->next;
        delete toDelete;
        return dummy.next;
    }
};
```

## Important Edge Cases

- Removing the head node (n equals list length).
- Single node list with n = 1.
