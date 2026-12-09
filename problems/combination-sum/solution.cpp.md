## Approach

Backtracking with unlimited reuse: at each step, either include the current candidate again (don't advance index) or move to the next candidate. Prune when the remaining target becomes negative.

## Complexity Analysis

- **Time Complexity:** O(2^(target/min)) in the worst case, bounded by the number of valid combinations.
- **Space Complexity:** O(target/min) recursion depth.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> combinationSum(vector<int>& candidates, int target) {
        vector<vector<int>> result;
        vector<int> cur;
        auto bt = [&](auto&& self, int i, int remain) -> void {
            if (remain == 0) { result.push_back(cur); return; }
            if (remain < 0 || i == (int)candidates.size()) return;
            // skip this candidate
            self(self, i + 1, remain);
            // use this candidate (can reuse)
            cur.push_back(candidates[i]);
            self(self, i, remain - candidates[i]);
            cur.pop_back();
        };
        bt(bt, 0, target);
        return result;
    }
};
```

## Important Edge Cases

- Target equals a single candidate → one combination of length 1.
- No combination sums to target → empty result.
- Large target with small candidates → many combinations possible.
