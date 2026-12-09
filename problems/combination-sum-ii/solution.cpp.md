## Approach

Sort the candidates first. Backtrack similarly to Combination Sum, but each candidate can only be used once (advance index). To avoid duplicates, skip consecutive identical candidates at the same recursion level.

## Complexity Analysis

- **Time Complexity:** O(2^n) in the worst case.
- **Space Complexity:** O(n) recursion depth.

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<vector<int>> combinationSum2(vector<int>& candidates, int target) {
        ranges::sort(candidates);
        vector<vector<int>> result;
        vector<int> cur;
        auto bt = [&](auto&& self, int i, int remain) -> void {
            if (remain == 0) { result.push_back(cur); return; }
            for (int j = i; j < (int)candidates.size() && candidates[j] <= remain; j++) {
                if (j > i && candidates[j] == candidates[j - 1]) continue;
                cur.push_back(candidates[j]);
                self(self, j + 1, remain - candidates[j]);
                cur.pop_back();
            }
        };
        bt(bt, 0, target);
        return result;
    }
};
```

## Important Edge Cases

- Duplicate candidates → sorting + skip ensures unique combinations.
- All candidates larger than target → empty result.
- Single candidate equal to target → one combination.
