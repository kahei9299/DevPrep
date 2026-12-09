## Approach

Use a max-heap. Repeatedly extract the two heaviest stones, smash them, and push the remainder (if nonzero) back. Continue until one or zero stones remain.

## Complexity Analysis

- **Time Complexity:** O(n log n) — at most n smashes, each with O(log n) heap operations.
- **Space Complexity:** O(n) for the heap.

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    int lastStoneWeight(vector<int>& stones) {
        priority_queue<int> maxH(stones.begin(), stones.end());
        while (maxH.size() > 1) {
            int a = maxH.top(); maxH.pop();
            int b = maxH.top(); maxH.pop();
            if (a != b) maxH.push(a - b);
        }
        return maxH.empty() ? 0 : maxH.top();
    }
};
```

## Important Edge Cases

- One stone → return it directly.
- Two equal stones → both destroyed, return 0.
- All stones equal → alternating destruction, depends on parity.
