## Approach

Traverse both lists simultaneously, adding corresponding digits plus a carry. Build the result list node by node. After both lists are exhausted, add a final node if carry remains.

## Complexity Analysis

- **Time Complexity:** O(max(m, n)).
- **Space Complexity:** O(max(m, n)) for the result list.

## C++20 Implementation

```cpp
class Solution {
public:
    ListNode* addTwoNumbers(ListNode* l1, ListNode* l2) {
        ListNode dummy;
        ListNode* tail = &dummy;
        int carry = 0;
        while (l1 || l2 || carry) {
            int sum = carry;
            if (l1) { sum += l1->val; l1 = l1->next; }
            if (l2) { sum += l2->val; l2 = l2->next; }
            carry = sum / 10;
            tail->next = new ListNode(sum % 10);
            tail = tail->next;
        }
        return dummy.next;
    }
};
```

## Important Edge Cases

- Lists of different lengths.
- Final carry producing an extra digit (e.g. 999 + 1).
- One list is empty.
