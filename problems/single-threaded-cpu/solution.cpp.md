## Approach

Sort tasks by enqueue time (keeping original indices). Simulate: advance time to the next available task, push all tasks available at current time into a min-heap ordered by (processing time, index). Pop the shortest task, advance time by its processing time, and repeat.

## Complexity Analysis

- **Time Complexity:** O(n log n) — sorting and n heap operations.
- **Space Complexity:** O(n) for the sorted array and heap.

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<int> getOrder(vector<vector<int>>& tasks) {
        int n = tasks.size();
        vector<int> idx(n);
        iota(idx.begin(), idx.end(), 0);
        ranges::sort(idx, [&](int a, int b) { return tasks[a][0] < tasks[b][0]; });

        // {processingTime, originalIndex}
        using P = pair<int, int>;
        priority_queue<P, vector<P>, greater<P>> pq;
        vector<int> result;
        long long time = 0;
        int i = 0;
        while (i < n || !pq.empty()) {
            if (pq.empty() && i < n && time < tasks[idx[i]][0]) {
                time = tasks[idx[i]][0];
            }
            while (i < n && tasks[idx[i]][0] <= time) {
                pq.push({tasks[idx[i]][1], idx[i]});
                i++;
            }
            auto [dur, id] = pq.top(); pq.pop();
            result.push_back(id);
            time += dur;
        }
        return result;
    }
};
```

## Important Edge Cases

- All tasks available at time 0 → pure shortest-job-first.
- Large enqueue times → must jump forward to avoid infinite loop.
- Ties in processing time → break by original index (smaller index first).
