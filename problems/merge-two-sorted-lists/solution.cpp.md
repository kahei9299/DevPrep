## Approach

Use a dummy head node. Compare the front of each list and append the smaller node. After one list is exhausted, attach the remainder of the other.

## Complexity Analysis

- **Time Complexity:** O(m + n).
- **Space Complexity:** O(1) extra (reusing existing nodes).

## C++20 Implementation

```cpp
class Solution {
public:
    ListNode* mergeTwoLists(ListNode* list1, ListNode* list2) {
        ListNode dummy;
        ListNode* tail = &dummy;
        while (list1 && list2) {
            if (list1->val <= list2->val) {
                tail->next = list1;
                list1 = list1->next;
            } else {
                tail->next = list2;
                list2 = list2->next;
            }
            tail = tail->next;
        }
        tail->next = list1 ? list1 : list2;
        return dummy.next;
    }
};
```

## Important Edge Cases

- One or both lists empty.
- Lists of very different lengths.
- All elements in one list smaller than all in the other.
