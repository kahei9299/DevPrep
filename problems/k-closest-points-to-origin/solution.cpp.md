## Approach

Use a max-heap of size k keyed on squared distance. For each point, push it; if the heap exceeds size k, pop the farthest. The remaining k points are the closest. No need for square roots since we only compare distances.

## Complexity Analysis

- **Time Complexity:** O(n log k) — each of n points does at most one push and one pop.
- **Space Complexity:** O(k) for the heap.

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    vector<vector<int>> kClosest(vector<vector<int>>& points, int k) {
        auto dist = [](const vector<int>& p) { return p[0] * p[0] + p[1] * p[1]; };
        auto cmp = [&](const vector<int>& a, const vector<int>& b) {
            return dist(a) < dist(b);
        };
        priority_queue<vector<int>, vector<vector<int>>, decltype(cmp)> maxH(cmp);
        for (auto& p : points) {
            maxH.push(p);
            if ((int)maxH.size() > k) maxH.pop();
        }
        vector<vector<int>> result;
        while (!maxH.empty()) {
            result.push_back(maxH.top());
            maxH.pop();
        }
        return result;
    }
};
```

## Important Edge Cases

- k equals number of points → return all.
- Points at the same distance → any k of them is acceptable.
- Points at the origin → distance is 0.
