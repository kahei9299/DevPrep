## Approach

Sort intervals by size (right - left + 1). Sort queries while keeping original indices. Sweep through sorted intervals, adding each to a Union-Find or use an offline sweep: sort intervals by left, sort queries, use a min-heap of (size, right). For each query, push all intervals starting ≤ query, pop expired ones (right < query), and answer from the heap top.

## Complexity Analysis

- **Time Complexity:** O(n log n + q log q) where n = intervals, q = queries.
- **Space Complexity:** O(n + q).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
#include <queue>
using namespace std;

class Solution {
public:
    vector<int> minInterval(vector<vector<int>>& intervals, vector<int>& queries) {
        ranges::sort(intervals);
        int q = queries.size();
        vector<int> idx(q);
        iota(idx.begin(), idx.end(), 0);
        ranges::sort(idx, [&](int a, int b) { return queries[a] < queries[b]; });
        
        priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> pq;
        vector<int> ans(q, -1);
        int i = 0;
        for (int qi : idx) {
            int x = queries[qi];
            while (i < (int)intervals.size() && intervals[i][0] <= x) {
                pq.push({intervals[i][1] - intervals[i][0] + 1, intervals[i][1]});
                i++;
            }
            while (!pq.empty() && pq.top().second < x) pq.pop();
            if (!pq.empty()) ans[qi] = pq.top().first;
        }
        return ans;
    }
};
```

## Important Edge Cases

- Query outside all intervals: -1.
- Multiple intervals of same size containing a query.
