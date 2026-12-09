## Approach

Traverse the linked list. Between each pair of adjacent nodes, insert a new node with value `gcd(node->val, node->next->val)`.

## Complexity Analysis

- **Time Complexity:** O(n · log(max_val)) — n nodes, GCD is O(log) per pair.
- **Space Complexity:** O(n) for the new nodes.

## C++20 Implementation

```cpp
#include <numeric>
using namespace std;

class Solution {
public:
    ListNode* insertGreatestCommonDivisors(ListNode* head) {
        ListNode* cur = head;
        while (cur && cur->next) {
            int g = gcd(cur->val, cur->next->val);
            ListNode* node = new ListNode(g, cur->next);
            cur->next = node;
            cur = node->next;
        }
        return head;
    }
};
```

## Important Edge Cases

- Single node: return as-is, no GCD to insert.
- All nodes have the same value: GCD nodes equal that value.
