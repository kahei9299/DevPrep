## Approach

Greedy: sort projects by capital requirement. Use a min-heap to track available projects, and a max-heap to pick the most profitable among them. For each of k rounds, add all projects whose capital requirement ≤ current capital to the max-heap, then pick the most profitable one.

## Complexity Analysis

- **Time Complexity:** O(n log n) for sorting plus O(n log n) for heap operations.
- **Space Complexity:** O(n) for the heaps.

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
#include <algorithm>
using namespace std;

class Solution {
public:
    int findMaximizedCapital(int k, int w, vector<int>& profits, vector<int>& capital) {
        int n = profits.size();
        vector<int> idx(n);
        iota(idx.begin(), idx.end(), 0);
        ranges::sort(idx, [&](int a, int b) { return capital[a] < capital[b]; });

        priority_queue<int> maxProfit;
        int i = 0;
        while (k-- > 0) {
            while (i < n && capital[idx[i]] <= w) {
                maxProfit.push(profits[idx[i]]);
                i++;
            }
            if (maxProfit.empty()) break;
            w += maxProfit.top();
            maxProfit.pop();
        }
        return w;
    }
};
```

## Important Edge Cases

- No affordable projects → return initial capital w.
- k larger than n → can pick at most n projects.
- Zero-profit projects → picking them wastes a selection.
