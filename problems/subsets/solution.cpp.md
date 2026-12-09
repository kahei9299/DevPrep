## Approach

Backtracking: for each element, choose to include or exclude it. At each index, branch two ways and collect the current subset when we've considered all elements. Alternatively, iterate through bitmasks from 0 to 2^n - 1.

## Complexity Analysis

- **Time Complexity:** O(n × 2^n) — 2^n subsets, each takes O(n) to copy.
- **Space Complexity:** O(n) recursion depth (output not counted).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> subsets(vector<int>& nums) {
        vector<vector<int>> result;
        vector<int> cur;
        auto bt = [&](auto&& self, int i) -> void {
            if (i == (int)nums.size()) {
                result.push_back(cur);
                return;
            }
            self(self, i + 1);          // exclude
            cur.push_back(nums[i]);
            self(self, i + 1);          // include
            cur.pop_back();
        };
        bt(bt, 0);
        return result;
    }
};
```

## Important Edge Cases

- Empty input → one subset: the empty set.
- Single element → two subsets: {} and {element}.
- Order of subsets doesn't matter for correctness.
