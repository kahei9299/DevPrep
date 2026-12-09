## Approach

Sort the array to group duplicates. Backtrack as with Subsets, but skip duplicate elements at the same recursion level to avoid generating duplicate subsets.

## Complexity Analysis

- **Time Complexity:** O(n × 2^n) in the worst case.
- **Space Complexity:** O(n) recursion depth.

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<vector<int>> subsetsWithDup(vector<int>& nums) {
        ranges::sort(nums);
        vector<vector<int>> result;
        vector<int> cur;
        auto bt = [&](auto&& self, int i) -> void {
            result.push_back(cur);
            for (int j = i; j < (int)nums.size(); j++) {
                if (j > i && nums[j] == nums[j - 1]) continue;
                cur.push_back(nums[j]);
                self(self, j + 1);
                cur.pop_back();
            }
        };
        bt(bt, 0);
        return result;
    }
};
```

## Important Edge Cases

- All elements identical → subsets of sizes 0 to n, one each.
- No duplicates → same as Subsets.
- Empty array → one subset: the empty set.
