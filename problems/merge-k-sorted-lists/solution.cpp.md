## Approach

Use a min-heap (priority queue) to always extract the smallest node among all list heads. Push the extracted node's next back into the heap. Build the result by linking extracted nodes.

## Complexity Analysis

- **Time Complexity:** O(N log k) where N is total nodes and k is number of lists.
- **Space Complexity:** O(k) for the heap.

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    ListNode* mergeKLists(vector<ListNode*>& lists) {
        auto cmp = [](ListNode* a, ListNode* b) { return a->val > b->val; };
        priority_queue<ListNode*, vector<ListNode*>, decltype(cmp)> pq(cmp);
        for (auto* l : lists) {
            if (l) pq.push(l);
        }
        ListNode dummy;
        ListNode* tail = &dummy;
        while (!pq.empty()) {
            auto* node = pq.top(); pq.pop();
            tail->next = node;
            tail = node;
            if (node->next) pq.push(node->next);
        }
        return dummy.next;
    }
};
```

## Important Edge Cases

- Some lists are empty (null).
- All lists empty — returns null.
- Single list — returned as-is.
